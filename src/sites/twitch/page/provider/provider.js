// Twitch's provider: the middle layer between the VR shell and the twitch-*.js site files
// (ARCHITECTURE.md, "The provider"; the interface every site's provider offers is described in
// src/sites/youtube/page/provider/provider.js). It says what's playing (a live stream, a VOD,
// or a clip, which plays as its VOD), fills the controls panel (docs/twitch.md, "Control
// panel plan": playback, seeking on VODs, Quality with Auto, Speed on VODs, Volume, the title
// and info line, the channel, Follow through Twitch's own button, ads), shows the screens
// Twitch won't play past (a content warning, a restriction, an offline channel, a clip) as a
// picture with their choices, and follows a raid when Twitch's page moves to the new channel.
(function (ns) {
  'use strict';

  const { twitch, twitchPage: page } = ns;
  const C = () => ns.twitchChannel, D = () => ns.twitchData;
  const tr = (key, vars) => ns.i18n.t(key, vars);   // words in the interface language (strings-en.js)
  const cached = (fn, ms, fallback) => ns.twitchData.cached(fn, ms, fallback);
  const lang = () => ns.i18n.current();
  // Numbers: whole in the interface language ("12,345"), and short ("920K", i18n.js).
  const whole = n => { try { return Number(n).toLocaleString(lang()); } catch (_) { return String(n); } };
  const short = n => ns.i18n.compactNumber(n);
  // Seconds -> "m:ss", or "h:mm:ss" from an hour up (Twitch's own uptime style).
  function clock(t) {
    t = Math.max(0, Math.floor(t || 0));
    const s = t % 60, m = Math.floor(t / 60) % 60, h = Math.floor(t / 3600), ss = String(s).padStart(2, '0');
    return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
  }
  const SEP = '  ·  ';                                 // between the info line's pieces

  // ---------------------------------------------------------------- what's playing
  // The page whose video VR shows: a channel's own page (live, or offline), a VOD or a clip.
  // Kept while Twitch's page shows something else and its player still plays that (the mini
  // player, e.g. while browsing); null once nothing plays. { kind, login, videoId, clip, key }.
  let watched = null, routeHref = null, routeNow = null;
  const isWatchPage = r => (r.kind === 'channel' && !r.tab) || r.kind === 'vod' || r.kind === 'clip';
  const keyOf = r => (r.kind === 'vod' ? `vod:${r.videoId}` : r.kind === 'clip' ? `clip:${r.clip}` : `ch:${r.login}`);
  function watchedNow() {
    if (location.href !== routeHref) { routeHref = location.href; routeNow = page.route(); }
    const r = routeNow;
    if (isWatchPage(r)) { const key = keyOf(r); if (!watched || watched.key !== key) watched = { ...r, key }; }
    else if (!twitch.video()) watched = null;
    return watched;
  }

  // What Twitch says about the watched page (twitch-channel.js), loaded in the background and
  // read again every 30 s (a live stream's viewers, going live or offline):
  //   channel page: { kind: 'channel', channel, latest (its newest video, while offline) }
  //   VOD:          { kind: 'vod', vod, channel, storyboard (seek previews, or null) }
  //   clip:         { kind: 'clip', clip }
  // null until the first answer (and for a page Twitch has nothing about).
  const REFRESH_MS = 30000;
  // The VR session's actions (the newest session), for the provider's own toggle() / seek().
  let activeActions = null;

  let info = { key: '', at: -Infinity, busy: false, data: null };
  async function load(w, old) {
    if (w.kind === 'channel') {
      const channel = await C().channel(w.login);
      const latest = channel && !channel.live ? ((await C().videos(w.login, null, 'TIME')).items[0] || null) : null;
      return { kind: 'channel', channel, latest };
    }
    if (w.kind === 'vod') {
      const vod = await C().vod(w.videoId);
      const channel = vod && vod.channel ? await C().channel(vod.channel.login) : null;
      // (the previews don't change: loaded once per video)
      const storyboard = old && old.kind === 'vod' && old.storyboard ? old.storyboard
        : vod ? await C().storyboard(vod.storyboard).catch(() => null) : null;
      return { kind: 'vod', vod, channel, storyboard };
    }
    return { kind: 'clip', clip: await C().clip(w.clip) };
  }
  function infoFor(w) {
    const key = w ? w.key : '';
    if (key !== info.key) info = { key, at: -Infinity, busy: false, data: null };
    const now = performance.now();
    if (w && !info.busy && now - info.at > REFRESH_MS) {
      const mine = info;
      mine.busy = true; mine.at = now;
      load(w, mine.data).then(d => { mine.data = d; }, err => ns.log.warn('[streamxr] Twitch details unavailable:', err && err.message || err))
        .finally(() => { mine.busy = false; });
    }
    return info.data;
  }
  // Read again now (after Follow, or when the page shows something new about the stream).
  const reloadInfo = () => { info.at = -Infinity; };

  // Is a picture actually playing in Twitch's <video> (not just an idle player)?
  function videoPlaying() {
    const v = twitch.video();
    return !!v && v.readyState >= 2 && v.videoWidth > 0;
  }

  // ---------------------------------------------------------------- quality
  // The Quality button's icons (Material Symbols) for one of the player's qualities: 4K, 2K,
  // Full HD, HD, "high quality off" below that, plus 60 fps under it at 50 fps and up.
  function qualityIcons(q) {
    if (!q) return ['high_quality'];
    const h = q.height || 0;
    const icon = h >= 2160 ? '4k' : h >= 1440 ? '2k' : h >= 1080 ? 'full_hd' : h >= 720 ? 'hd' : 'high_quality_off';
    return [icon, ...((q.framerate || 0) >= 50 ? ['60fps'] : [])];
  }
  // A quality's name as Twitch's menu writes it ("1080p60 (Source)" for the broadcast itself).
  const qualityLabel = q => (q.group === 'chunked' ? tr('tw.source', { quality: q.name }) : q.name);
  // The shell's quality state: Auto, then the player's qualities, best first; null (greyed)
  // while the player has none.
  function qualityState() {
    const list = twitch.qualities();
    if (!list.length) return null;
    const auto = twitch.isAutoQuality(), name = twitch.quality(), now = list.find(q => q.name === name) || null;
    const levels = [{ id: 'auto', label: tr('tw.auto'), icons: ['high_quality'] },
      ...list.map(q => ({ id: q.name, label: qualityLabel(q), icons: qualityIcons(q) }))];
    if (auto) return { current: 'auto', currentLabel: now ? tr('tw.autoNow', { quality: now.name }) : tr('tw.auto'), icons: qualityIcons(now), levels };
    return { current: name, currentLabel: now ? qualityLabel(now) : name || '', icons: qualityIcons(now), levels };
  }

  // The frame rates animated emotes can play at (Settings → Chat → Animation frame rate: StreamXR's
  // own, 10 by default): low, to spare the headset.
  const ANIM_FPS = [5, 10, 15, 20, 30];

  // ---------------------------------------------------------------- the theme
  // Twitch's colors (design-choices.md, "Twitch's colors"): Twitch Purple as the accent and
  // the Material 3 seed, white on it; the "Twitch" theme adds its dark backgrounds
  // (#0E0E10 page, #18181B panels, #26262C raised), its text (#EFEFF1) and its light purple
  // for links and purple text (#BF94FF).
  const M3_THEME = { accent: '#9147FF', accentPressed: '#772CE8', dark: '#0E0E10', onAccent: '#FFFFFF', seed: '#9147FF', scheme: 'fidelity',
    live: '#E91916', onLive: '#FFFFFF' };   // (Twitch's LIVE red, as on its own badges)
  const TWITCH_PALETTE = {
    surface: '#18181B', surfaceDim: '#0E0E10', surfaceBright: '#3A3A3D',
    surfaceContainerLowest: '#0E0E10', surfaceContainerLow: '#141417', surfaceContainer: '#18181B',
    surfaceContainerHigh: '#1F1F23', surfaceContainerHighest: '#26262C', surfaceVariant: '#26262C',
    onSurface: '#EFEFF1', onSurfaceVariant: '#ADADB8', outline: '#53535F', outlineVariant: '#35353B',
    secondaryContainer: '#35353B', onSecondaryContainer: '#EFEFF1', secondary: '#BF94FF', onSecondary: '#0E0E10',
    primary: '#9147FF', onPrimary: '#FFFFFF', primaryContainer: '#26262C', onPrimaryContainer: '#EFEFF1',
    tertiary: '#BF94FF', onTertiary: '#0E0E10', tertiaryContainer: '#2D1B4E', onTertiaryContainer: '#E5D4FF',
    inverseSurface: '#EFEFF1', inverseOnSurface: '#18181B', surfaceTint: '#9147FF',
  };

  // ---------------------------------------------------------------- a session
  // One VR session's side of Twitch (the interface: youtube/page/provider/provider.js).
  function session() {
    // Ads (twitch-player.js ad(): Twitch's countdown and label). An ad's length is the
    // longest countdown seen since it began (the page only shows what's left); the next ad of
    // a break starts the count again. Not skippable.
    let adSeen = null;                                   // { position, duration }
    const adNow = cached(() => {
      const a = twitch.ad();
      if (!a) { adSeen = null; return null; }
      const remaining = a.remaining == null ? 0 : a.remaining;
      if (!adSeen || adSeen.position !== a.position || remaining > adSeen.duration) adSeen = { position: a.position, duration: Math.max(1, remaining) };
      return { position: adSeen.duration - remaining, duration: adSeen.duration, remaining,
        pod: a.count ? tr('tw.adPod', { position: a.position, count: a.count }) : '', skippable: false, skipIn: null, canSkipInVR: false, label: a.label };
    }, 200, null);
    const displayAd = cached(() => twitch.displayAd(), 1000, false);

    // The page's own screens and buttons, read a few times a second.
    const gate = cached(() => page.contentGate(), 300, null);
    const raidLeavable = cached(() => page.canLeaveRaid(), 500, false);   // (Twitch's Leave Raid button is on the page)
    // The viewer's chat settings (Twitch's own, twitchChat.settings(), plus StreamXR's readable name
    // colors and the top supporters' line: each on unless switched off here), for the Chat panel
    // and Settings' Chat tab.
    const chatSettings = cached(() => ({ ...ns.twitchChat.settings(), readable: ns.storage.get('twReadableColors') !== 'false',
      leaderboard: ns.storage.get('twLeaderboard') !== 'false',
      animFps: ANIM_FPS.includes(+ns.storage.get('twAnimFps')) ? +ns.storage.get('twAnimFps') : 10 }), 500, null);
    const followUi = cached(() => ({ can: page.canFollow(), on: page.canUnfollow() }), 300, { can: false, on: false });
    let followBusy = false, lowLatency = null;          // (the Low latency switch: what was asked, while Twitch's switch is being pressed)

    // Raids: while the watched channel raids another, the countdown in the info line (live
    // topic raid.<channel id>); when it ends, Twitch's page moves to the new channel and VR
    // follows it like any other move (watchedNow).
    let raid = null, raidSub = { id: null, stop: () => {} };
    function followRaids(channelId) {
      if (raidSub.id === channelId) return;
      raidSub.stop(); raid = null;
      raidSub = { id: channelId, stop: channelId ? D().listen(`raid.${channelId}`, msg => {
        const type = (msg && msg.type) || '', r = msg && (msg.raid || (msg.data && msg.data.raid));
        if (/^raid_update/.test(type) && r) {
          const name = r.target_display_name || r.target_login || '';
          raid = { name, endsAt: Date.now() + (r.remaining_duration_seconds || 0) * 1000, startedAt: raid && raid.name === name ? raid.startedAt : Date.now() };
        }
        else if (/^raid_(go|cancel)/.test(type)) raid = null;
      }) : () => {} };
    }

    // The viewer count as Twitch's own page gets it: the live topic video-playback-by-id.<channel
    // id> sends { type: 'viewcount', viewers } now and then; it wins over the count read every
    // REFRESH_MS (viewersNow: { id (the channel's), viewers } | null).
    let viewSub = { id: null, stop: () => {} }, viewersNow = null;
    function followViewers(channelId) {
      if (viewSub.id === channelId) return;
      viewSub.stop(); viewersNow = null;
      viewSub = { id: channelId, stop: channelId ? D().listen(`video-playback-by-id.${channelId}`, msg => {
        const n = msg && (msg.viewers != null ? msg.viewers : msg.data && msg.data.viewers);
        if (msg && msg.type === 'viewcount' && Number.isFinite(+n)) viewersNow = { id: channelId, viewers: +n };
      }) : () => {} };
    }

    // The seek bar's preview for a time on a VOD: the tile of its storyboard (null without one).
    function storyboard(t) {
      const d = info.data, sb = d && d.kind === 'vod' && d.storyboard;
      if (!sb || !sb.interval || !sb.count) return null;
      const per = sb.cols * sb.rows, i = Math.max(0, Math.min(sb.count - 1, Math.floor(t / sb.interval)));
      const sheet = Math.min(sb.images.length - 1, Math.floor(i / per)), k = i % per;
      return { url: sb.images[sheet], col: k % sb.cols, row: Math.floor(k / sb.cols), cols: sb.cols, rows: sb.rows, tileWidth: sb.width, tileHeight: sb.height };
    }

    // How much of a VOD is loaded ahead (seconds), from the <video> when its clock matches
    // the player's; else null.
    function bufferedEnd(position) {
      const v = twitch.video();
      if (!v || Math.abs(v.currentTime - position) > 2) return null;
      for (let i = 0; i < v.buffered.length; i++) if (v.buffered.start(i) <= position + 0.5 && v.buffered.end(i) >= position) return v.buffered.end(i);
      return null;
    }

    // Follow: through Twitch's own button (signed in; it carries Twitch's integrity token,
    // which StreamXR never makes). Unfollowing asks first, in VR's dialog.
    function clickFollow(shell, name, panel) {
      if (followBusy) return;
      const on = followUi().on;
      const change = () => {
        followBusy = true;
        Promise.resolve(on ? page.unfollow() : page.follow()).then(ok => {
          if (!ok) ns.log.warn('[streamxr] Twitch’s Follow button didn’t answer');
          reloadInfo();
        }, err => ns.log.warn('[streamxr] following failed:', err)).finally(() => {
          followBusy = false; followUi.reset();
          D().sleep(1500).then(() => { const f = panel && panel('following'); if (f && f.refresh) f.refresh(); });   // (the Following panel's lists, a moment later)
        });
      };
      if (!on) { change(); return; }
      // (not the danger color: Twitch's own asks in purple)
      Promise.resolve(shell && shell.confirm ? shell.confirm({ title: tr('tw.unfollowName', { name }), confirm: tr('tw.unfollow') }) : true)
        .then(yes => { if (yes) change(); });
    }

    // What the watched page is, in the controls panel's terms. -> { title, live (a live stream
    // playing), channel, blocked: null | { info: [pieces], actions, poster: [urls] } (a screen
    // Twitch won't play past: the picture and its choices), stats: [info pieces] }.
    function describe(w, d) {
      if (!w) return { title: tr('tw.noVideo'), blocked: null, none: true };
      if (!d) return { title: tr('tw.loading'), live: w.kind === 'channel' && twitch.isLive(), channel: null, blocked: w.kind === 'clip' ? { info: [], actions: [], poster: null } : null, stats: [] };
      const pill = (id, label, look, width) => ({ id, kind: 'pill', look, label, width });
      if (d.kind === 'clip') {
        const c = d.clip;
        if (!c) return { title: tr('tw.clipNoVideo'), channel: null, blocked: { info: [{ text: tr('tw.clipNoVideo'), color: 'error' }], actions: [], poster: null }, stats: [] };
        return { title: c.title, channel: null, stats: [],
          blocked: { info: [{ text: c.vod ? tr('tw.clipNote') : tr('tw.clipNoVideo'), color: c.vod ? 'onSurfaceVariant' : 'error' }],
            actions: c.vod ? [pill('clipvideo', tr('tw.watchClipVideo'), 'primary', 250)] : [], poster: c.thumb ? [c.thumb] : null } };
      }
      if (d.kind === 'vod') {
        const v = d.vod;
        if (!v) return { title: tr('tw.restrictedOther'), channel: d.channel, blocked: { info: [{ text: tr('tw.restrictedOther'), color: 'error' }], actions: [], poster: null }, stats: [] };
        const date = v.publishedAt ? new Date(v.publishedAt).toLocaleDateString(lang(), { month: 'short', day: 'numeric', year: 'numeric' }) : '';
        const stats = [ns.vrKit.viewsText(whole(v.views)), date, v.game].filter(Boolean);
        const blocked = v.restricted && !videoPlaying()
          ? { info: [{ text: /SUB/.test(v.restriction || '') ? tr('tw.restricted') : tr('tw.restrictedOther'), color: 'error' }], actions: [], poster: v.thumb ? [D().sized(v.thumb, 1280, 720), v.thumb] : null } : null;
        return { title: v.title, live: false, channel: d.channel, stats, blocked };
      }
      // A channel's page: live, or offline.
      const ch = d.channel;
      if (!ch) return { title: w.login, live: false, channel: null, blocked: null, stats: [] };
      const s = ch.live;
      if (!s && !videoPlaying()) {
        const last = ch.lastBroadcast && ch.lastBroadcast.title;
        return { title: ch.name, live: false, channel: ch, stats: [],
          blocked: { info: [{ text: [tr('tw.offline'), last ? tr('tw.lastStream', { title: last }) : ''].filter(Boolean).join(SEP), color: 'onSurfaceVariant' }],
            actions: d.latest ? [pill('latest', tr('tw.watchLatest'), 'primary', 300)] : [],
            poster: [ch.offlineImage, ch.banner].filter(Boolean) } };
      }
      const g = gate();
      const preview = [D().previewOf(ch.login, 1280, 720)];
      if (g) {
        return { title: s ? s.title : ch.name, live: true, channel: ch, stats: [],
          blocked: { info: [{ text: g.labels ? tr('tw.gate', { labels: g.labels }) : tr('tw.gatePlain'), color: 'error' }],
            actions: [pill('start', tr('tw.startWatching'), 'primary', 230), pill('home', tr('tw.goHome'), 'secondary', 150)], poster: preview } };
      }
      if (s && s.restriction && !videoPlaying()) {
        return { title: s.title, live: true, channel: ch, stats: [],
          blocked: { info: [{ text: /SUB/.test(s.restriction) ? tr('tw.restricted') : tr('tw.restrictedOther'), color: 'error' }], actions: [], poster: preview } };
      }
      const viewers = viewersNow && viewersNow.id === ch.id ? viewersNow.viewers : s && s.viewers;   // (the live topic's, when it has spoken)
      const stats = s ? [s.game && s.game.name, ns.vrKit.viewsText(whole(viewers), true), s.startedAt ? tr('tw.liveFor', { time: clock((Date.now() - s.startedAt) / 1000) }) : ''].filter(Boolean) : [];
      return { title: s ? s.title : ch.name, live: true, channel: ch, stats, blocked: null };
    }

    // The controls panel's "now playing" from describe(): the info line, the channel, and the
    // creator row's pills (Follow, or a blocked screen's choices).
    function nowPlaying(it, ad) {
      if (it.none) return { info: [{ text: tr('tw.noVideoHint'), color: 'onSurfaceVariant' }], creator: null, actions: [], queue: null };
      const ch = it.channel;
      let info;
      if (it.blocked) info = it.blocked.info;
      else if (ad) info = [{ text: ad.label || '', color: 'onSurfaceVariant' }];
      else info = [{ text: it.stats.join(SEP), color: 'onSurfaceVariant' }];
      // (a clip playing in its VOD: which video it's from, or that it ended)
      if (inClip() && !it.blocked && !ad) info = [{ text: clipRun.ended ? tr('tw.clipEnded') : tr('tw.clipFrom', { title: it.title }), color: clipRun.ended ? 'secondary' : 'onSurfaceVariant' }];
      if (raid) info = [...info, { text: `${info.some(p => p.text) ? SEP : ''}${tr('tw.raiding', { name: raid.name, time: clock((raid.endsAt - Date.now()) / 1000) })}`, color: 'secondary' }];
      if (!it.blocked && displayAd()) info = [...info, { text: `${info.some(p => p.text) ? SEP : ''}${tr('tw.displayAd')}`, color: 'onSurfaceVariant' }];
      const f = followUi(), canFollow = D().signedIn() && (f.can || f.on);
      const follow = followBusy ? { look: 'busy', label: '…' } : f.on ? { look: 'secondary', label: tr('tw.following') } : { look: 'primary', label: tr('tw.follow') };
      return {
        info,
        creator: ch ? { name: ch.name, badge: ch.partner ? 'twitchPartner' : null, stats: tr('tw.followers', { n: short(ch.followers) }) } : null,
        actions: it.blocked ? it.blocked.actions : [{ id: 'follow', kind: 'pill', width: 170, hidden: !canFollow, ...follow }],
        queue: null,
      };
    }

    // Clips: a clip's own video can't be drawn, so VR plays the clip's part of its VOD and shows
    // only that: a clip page opened in VR moves Twitch's page to the VOD at the clip's moment by
    // itself (once per clip and session; back on the clip page, its button does it again), and
    // while that VOD is open the controls panel is the clip's: its title, a seek bar from the
    // clip's start to its end, seeking kept inside it, a pause at its end, and Play there plays
    // the clip again. clipRun, while the clip's VOD is open: { vodId, start, end (s, in the VOD),
    // title, reached (playback got to the clip's part), ended (paused at its end), nudged (ms:
    // when VR last moved the VOD to the clip's start) }.
    const clipsOpened = new Set();
    let clipRun = null;
    function playClip(c) {
      clipRun = { vodId: String(c.vod.id), start: c.vod.offset, end: c.vod.offset + (c.length > 0 ? c.length : 30), title: c.title, reached: false, ended: false, nudged: -Infinity };
      page.navigate(`/videos/${c.vod.id}?t=${Math.floor(c.vod.offset)}s`);
    }
    // Is the clip's VOD open now (the clip shown in its place)?
    const inClip = () => !!clipRun && !!watched && watched.kind === 'vod' && String(watched.videoId) === clipRun.vodId;
    // Keep a seek inside the clip: a time in the VOD, clamped to the clip's part.
    const clipClamp = t => Math.max(clipRun.start, Math.min(clipRun.end - 0.25, t));
    function followClip(w, d) {
      if (w && w.kind === 'clip') {
        if (d && d.kind === 'clip' && d.clip && d.clip.vod && !clipsOpened.has(w.key)) { clipsOpened.add(w.key); playClip(d.clip); }
        return;
      }
      if (!clipRun) return;
      if (!inClip()) { clipRun = null; return; }
      const pos = twitch.position(), now = performance.now();
      if (pos >= clipRun.start - 2 && pos <= clipRun.end) clipRun.reached = true;
      // (the VOD opened somewhere else, e.g. where this account last stopped: to the clip's start)
      if (!clipRun.reached) { if (twitch.duration() && now - clipRun.nudged > 1500) { clipRun.nudged = now; twitch.seekTo(clipRun.start); } return; }
      if (!clipRun.ended && pos >= clipRun.end) { clipRun.ended = true; twitch.pause(); }
    }
    // Play / Pause on the clip: at its end, play it again from its start.
    function toggleClip() {
      if (clipRun.ended || twitch.position() >= clipRun.end - 0.25) { clipRun.ended = false; twitch.seekTo(clipRun.start); twitch.play(); }
      else twitch.toggle();
    }
    const seekClip = t => { clipRun.ended = false; twitch.seekTo(clipClamp(t)); };

    // Whose chat the Chat panel shows (chat.js): a channel's live chat (live or offline), a
    // past broadcast's or highlight's replay (with the video's place in it), or none (an
    // upload, a clip page, nothing playing).
    function chatOf(w, d) {
      if (!w || !d) return null;
      if (w.kind === 'channel' && d.kind === 'channel' && d.channel) return { mode: 'live', login: d.channel.login, channelId: d.channel.id };
      if (w.kind === 'vod' && d.kind === 'vod' && d.vod && /^(ARCHIVE|HIGHLIGHT|PAST_PREMIERE)$/.test(d.vod.type || '')) {
        return { mode: 'replay', videoId: String(w.videoId), login: d.channel ? d.channel.login : '', channelId: d.channel ? d.channel.id : '',
          position: twitch.position(), clip: inClip() };
      }
      return null;
    }

    // "<channel> is live": a followed channel going live (signed in). Every LIVE_CHECK_MS the
    // followed channels live now (twitchBrowse.followedLive) are compared with the last look
    // (the first look is only the starting point: no notes for channels already live when VR
    // starts); each one new to the list is a note, one at a time for NOTE_MS: a floating note
    // above the controls panel (shown while the panels are hidden and during ads too);
    // pressing it opens the stream. The channel playing now gets no note.
    const LIVE_CHECK_MS = 60000, NOTE_MS = 12000;
    const liveNotes = { known: null, queue: [], shown: null, until: 0, at: -Infinity, busy: false };
    function followLive(now, playingLogin) {
      const L = liveNotes;
      if (D().signedIn() && !L.busy && now - L.at > LIVE_CHECK_MS) {
        L.busy = true; L.at = now;
        ns.twitchBrowse.followedLive().then(list => {
          const logins = new Set(list.map(s => s.channel && s.channel.login).filter(Boolean));
          if (L.known) for (const s of list) if (s.channel && !L.known.has(s.channel.login)) L.queue.push(s);
          L.known = logins;
        }, err => ns.log.warn('[streamxr] Twitch followed channels unavailable:', err && err.message || err)).then(() => { L.busy = false; });
      }
      if (L.shown && now > L.until) L.shown = null;
      while (!L.shown && L.queue.length) {
        const s = L.queue.shift();
        if (s.channel.login !== playingLogin) { L.shown = s; L.until = now + NOTE_MS; }
      }
      return L.shown;
    }
    // The note itself (the shell's floating note: state.notes): the channel's picture, "X is
    // live", the stream's title and category; pressing it opens the stream (actions.note).
    function liveNote(s) {
      return { id: `live:${s.channel.login}`, image: s.channel.avatar || '', icon: 'notifications_active', action: true,
        text: tr('tw.live.isLive', { name: s.channel.name }), sub: [s.title, s.game && s.game.name].filter(Boolean).join('  ·  ') };
    }

    // Channel points (signed in, on a live stream): a Points button on the controls panel (the
    // balance as its label, tonal while the bonus chest waits) and its menu: the balance, Claim
    // bonus (Twitch's own button), the watch streak here, the drops in progress for the
    // stream's game, and the channel's rewards with their costs (one you can afford that asks for
    // no text redeems from here, after a confirm: redeem(); one that asks for text stays Twitch's page's). Read again every POINTS_MS, when the menu opens
    // and after a claim.
    const POINTS_MS = 60000;
    const pts = { login: null, data: null, streak: null, drops: [], at: -Infinity, busy: false, note: '' };
    let redeeming = false;                               // (a reward being redeemed through Twitch's page: the rest wait)
    function followPoints(now, login) {
      if (login !== pts.login) Object.assign(pts, { login, data: null, streak: null, drops: [], at: -Infinity, note: '' });
      if (!login || pts.busy || now - pts.at < POINTS_MS) return;
      pts.busy = true; pts.at = now;
      const C = ns.twitchChannel, warn = err => ns.log.warn('[streamxr] Twitch points unavailable:', err && err.message || err);
      Promise.all([C.points(login), C.streaks().catch(e => { warn(e); return []; }), C.drops().catch(e => { warn(e); return []; })]).then(([p, s, d]) => {
        if (pts.login !== login) return;
        pts.data = p; pts.streak = s.find(x => x.login === login) || null; pts.drops = d;
      }, warn).then(() => { pts.busy = false; });
    }
    const bonusOnPage = cached(() => page.bonusReady(), 500, false);
    function pointsButton(it) {
      const p = pts.data;
      if (!p) return null;
      const ready = p.bonusReady || bonusOnPage(), unit = p.name || tr('tw.points.name');
      const game = it.channel.live && it.channel.live.game ? it.channel.live.game.slug : '';
      const items = [{ id: 'balance', kind: 'header', text: `${p.points.toLocaleString()} ${unit}`, ...(p.image ? { thumb: p.image } : { icons: ['toll'] }) }];
      if (ready) items.push({ id: 'claim', icons: ['redeem'], text: tr('tw.points.claim') });
      if (pts.streak && pts.streak.value > 0) items.push({ id: 'streak', inert: true, icons: ['local_fire_department'], text: tr('tw.points.streak', { n: pts.streak.value }) });
      for (const c of pts.drops.filter(c => game && c.gameSlug === game)) {
        for (const x of c.drops.filter(x => !x.claimed)) {
          const done = x.required > 0 && x.watched >= x.required;
          items.push({ id: `drop:${x.name}`, inert: true, thumb: x.image, text: `${x.name}\n${c.campaign}`, progress: x.required ? x.watched / x.required : 0,
            trailing: done ? tr('tw.points.dropDone') : tr('tw.points.minutes', { watched: x.watched, required: x.required }) });
        }
      }
      // The channel's rewards, as Twitch's popup lists them (switched-off ones left out). One you
      // can redeem here (on, affordable, asking for no text) is pressable; the others are greyed
      // with why under the title (paused, sold out, asks for text, not enough points).
      const rewards = p.rewards.filter(r => r.on);
      if (rewards.length) items.push({ id: 'rewards', kind: 'header', text: tr('tw.points.rewards') });
      for (const r of rewards) {
        const why = r.bits ? tr('tw.points.bits') : r.paused ? tr('tw.points.paused') : !r.inStock ? tr('tw.points.soldOut') : r.input ? tr('tw.points.onTwitch')
          : r.cost > p.points ? tr('tw.points.notEnough', { unit }) : '';
        const can = !why && !redeeming;
        items.push({ id: `r:${r.id}`, inert: !can, disabled: !!why && !r.input && !r.bits, thumb: r.image,
          trailing: r.bits ? tr('tw.points.bitsCost', { n: r.bits.toLocaleString() }) : r.cost.toLocaleString(),
          text: why ? `${r.title}\n${why}` : r.title });
      }
      return { id: 'points', icon: 'toll', label: short(p.points), on: ready,
        menu: { items, note: pts.note || null, scroll: items.length > 8, width: 520, stay: true } };
    }
    function pointsExtra(itemId) {
      if (itemId == null) { pts.at = -Infinity; pts.note = ''; return; }   // (the menu opened: read again)
      if (itemId !== 'claim') return;
      page.claimBonus().then(ok => {
        pts.note = ok ? '' : tr('tw.points.claimFailed');
        if (ok && pts.data) pts.data.bonusReady = false;
        bonusOnPage.reset(); pts.at = -Infinity;
      });
    }
    // Redeem one of the channel's rewards from the Points menu (one that asks for no text):
    // asked first (it spends points), then Twitch's own rewards popup does it
    // (twitchPage.redeemReward); how it went shows as a floating note for REDEEM_NOTE_MS.
    const REDEEM_NOTE_MS = 6000;
    let redeemMsg = null;                                // { text, icon, until } while its note shows
    function redeem(rid, shell) {
      const p = pts.data, r = p && p.rewards.find(x => x.id === rid);
      if (!r || redeeming || !r.enabled || r.input || r.bits || r.cost > p.points) return;   // (never one paid with Bits)
      const unit = p.name || tr('tw.points.name');
      Promise.resolve(shell && shell.confirm ? shell.confirm({ title: tr('tw.points.redeemTitle', { title: r.title }),
        text: tr('tw.points.redeemText', { cost: r.cost.toLocaleString(), unit }), confirm: tr('tw.points.redeem') }) : false).then(yes => {
        if (!yes) return;
        redeeming = true;
        const say = noteFor;
        page.redeemReward({ title: r.title, cost: r.cost }).then(res => {
          if (res === 'ok') say(tr('tw.points.redeemed', { title: r.title }), 'check_circle');
          else say(res === 'disabled' ? tr('tw.points.redeemNotNow', { title: r.title }) : tr('tw.points.redeemFailed'), 'info');
        }, err => { say(tr('tw.points.redeemFailed'), 'info'); ns.log.warn('[streamxr] Twitch reward failed:', err && err.message || err); })
          .then(() => { redeeming = false; pts.at = -Infinity; });
      });
    }
    // A short result note (a reward redeemed, a channel followed …): shown for REDEEM_NOTE_MS.
    const noteFor = (text, icon) => { redeemMsg = { text, icon, until: performance.now() + REDEEM_NOTE_MS }; };
    const redeemNote = now => (redeemMsg && now < redeemMsg.until ? { id: `result:${redeemMsg.until}`, icon: redeemMsg.icon, text: redeemMsg.text } : null);

    // The bonus chest coming up: a floating note for BONUS_NOTE_MS (the Points button stays
    // tonal while it waits); pressing it claims the bonus (Twitch's own button).
    const BONUS_NOTE_MS = 12000;
    const bonus = { was: false, until: 0 };
    function bonusNote(now, ready, channelName) {
      if (ready && !bonus.was) bonus.until = now + BONUS_NOTE_MS;
      bonus.was = ready;
      if (!ready || now > bonus.until) return null;
      return { id: 'bonus', icon: 'redeem', action: true, text: tr('tw.points.bonusNote'), sub: tr('tw.points.bonusSub', { name: channelName }) };
    }

    let last = { it: null, d: null };                    // (what state() saw last, for onControl)
    function state() {
      const w = watchedNow(), d = infoFor(w);
      followClip(w, d);
      const it = describe(w, d), ad = it.blocked ? null : adNow();
      last = { it, d };
      followRaids(it.live && it.channel ? it.channel.id : null);
      followViewers(it.live && it.channel ? it.channel.id : null);
      const note = followLive(performance.now(), it.channel ? it.channel.login : (w && w.login) || '');   // ("<channel> is live")
      const onLive = D().signedIn() && it.live && it.channel && !it.blocked ? it.channel.login : null;
      followPoints(performance.now(), onLive);
      const points = onLive ? pointsButton(it) : null;   // (channel points: on a live stream, signed in)
      const ready = !!(onLive && pts.data && (pts.data.bonusReady || bonusOnPage()));
      const bonusUp = bonusNote(performance.now(), ready, it.channel ? it.channel.name : '');   // (the bonus chest: a note for a moment)
      const vod = w && w.kind === 'vod', paused = twitch.isPaused();
      const position = vod ? twitch.position() : 0, length = vod ? (twitch.duration() || (d && d.vod ? d.vod.length : 0)) : 0;
      // A live stream: no rewinding (Twitch has none), so -10 s / +10 s and the stick are off;
      // the bar is full, and the LIVE chip turns tonal while paused (pressing it plays again,
      // which Twitch starts at the live moment).
      const s = it.live && it.channel && it.channel.live, uptime = s && s.startedAt ? Math.max(1, (Date.now() - s.startedAt) / 1000) : 1;
      const st = {
        title: it.title || '', paused, ad, playable: !it.blocked && !it.none,
        time: it.live ? uptime : position, duration: it.live ? uptime : length,
        live: it.live ? { atHead: !paused, behind: 0, dvr: false } : null,
        buffered: vod && !ad ? bufferedEnd(position) : null,
        quality: it.none || it.blocked ? null : qualityState(),
        speed: twitch.speed(), speeds: vod ? twitch.speeds() : [1],
        volume: twitch.player() && !it.blocked ? { level: twitch.volume(), muted: twitch.isMuted() } : null,   // (a clip's own player isn't the one shown)
        chapters: d && d.kind === 'vod' && d.vod ? d.vod.chapters.map(c => ({ title: c.title, start: c.start })) : [], heatmap: [],
        nowPlaying: nowPlaying(it, ad),
        // (Points; the "is live" note floats above the panel while it shows)
        extras: { left: [], right: points ? [points] : [], seek: null },
        notes: [redeemNote(performance.now()), note ? liveNote(note) : null, bonusUp].filter(Boolean),   // (the first shows: a reward's result, a channel going live, the bonus)
        // For Twitch's panels (Settings):
        playback: { lowLatency: lowLatency == null ? page.lowLatencySetting() : lowLatency },
        watched: w, details: d,
        // For the Chat panel (chat.js): whose chat, and the raid this channel is making.
        chat: chatOf(w, d), raid: raid ? { ...raid, canLeave: raidLeavable() } : null,
        // (whether you follow this channel, from Twitch's Follow button: null when it isn't shown or signed out)
        following: (() => { const f = followUi(); return D().signedIn() && (f.can || f.on) ? f.on : null; })(),
        signedIn: D().signedIn(),                          // (the Following panel shows only then)
        chatSettings: chatSettings(),
      };
      if (it.none) return { ...st, time: 0, duration: 0, paused: true, live: null, buffered: null, chapters: [], ad: null, chat: null };
      // A clip (played in its VOD): only the clip's part, from 0 to its length.
      if (inClip() && !it.blocked) {
        const len = clipRun.end - clipRun.start, b = st.buffered;
        return { ...st, title: clipRun.title, time: Math.max(0, Math.min(len, position - clipRun.start)), duration: len, chapters: [],
          buffered: b == null ? null : Math.max(0, Math.min(len, b - clipRun.start)) };
      }
      return st;
    }

    // While Twitch won't play (a content warning, a restriction, offline, a clip): its picture.
    function poster() {
      const it = last.it;
      return it && it.blocked && it.blocked.poster && it.blocked.poster.length ? it.blocked.poster : null;
    }

    // The controls panel's controls the shell passes on: Follow, and a blocked screen's
    // choices; the title opens the About panel's Stream tab, the channel name the Channel panel.
    function onControl(id, panel, shell) {
      const d = last.d, it = last.it || {};
      if (id === 'action:follow') clickFollow(shell, it.channel ? it.channel.name : '', panel);
      else if (id === 'action:start') page.startWatching();
      else if (id === 'action:home') page.navigate('/');
      else if (id === 'action:latest' && d && d.latest) page.navigate(`/videos/${d.latest.id}`);
      else if (id === 'action:clipvideo' && d && d.clip && d.clip.vod) playClip(d.clip);
      else if (id === 'title' && panel('about')) panel('about').showStream();          // (the About panel's Stream tab)
      else if (id === 'creator' && panel('channel')) panel('channel').showCurrent();    // (the Channel panel on this channel)
      else if (id.startsWith('xi:points:r:')) redeem(id.slice(12), shell);              // (a reward in the Points menu)
      else return false;
      return true;
    }

    const hasVideo = () => !!provider.video();
    const actions = {
      // The shell's (vr-panel.js): playback, the seek bar (VODs), menus.
      // (a clip: inside its part of the VOD, times from its start)
      toggle: () => { if (!hasVideo()) return; if (inClip()) toggleClip(); else twitch.toggle(); },
      seekBy: s => { if (!hasVideo()) return; if (inClip()) seekClip(twitch.position() + s); else twitch.seekBy(s); },   // (VODs only: twitch-player.js)
      seekTo: t => { if (!hasVideo()) return; if (inClip()) seekClip(clipRun.start + t); else twitch.seekTo(t); },
      goLive: () => twitch.play(),                                  // (a paused live stream: Twitch plays from the live moment)
      setQuality: q => twitch.setQuality(q),
      setSpeed: r => twitch.setSpeed(r),
      setVolume: v => twitch.setVolume(v),
      setMuted: on => twitch.setMuted(on),
      storyboard: t => (watched && watched.kind === 'vod' ? storyboard(inClip() ? clipRun.start + t : t) : null),
      seekVod: t => { if (hasVideo()) twitch.seekTo(t); },          // (a time in the whole VOD: the chat replay's "jump here")
      leaveRaid: () => { if (page.leaveRaid()) raid = null; },        // (the Chat panel's raid card: Twitch's own button)
      // The Channel and About panels: moving Twitch's page (VR follows it), and Follow through
      // Twitch's own button (Promises of bool; the Channel panel asks before unfollowing).
      navigate: path => page.navigate(path),
      follow: () => page.follow().finally(() => followUi.reset()),
      unfollow: () => page.unfollow().finally(() => followUi.reset()),
      // Another channel (the Channel panel showing one not playing): its Videos page's button, in a hidden frame.
      // (how it went shows as a floating note: the panels may have faded meanwhile)
      followChannel: (login, name, on) => page.followChannel(login, name, on).then(ok => {
        noteFor(ok ? tr(on ? 'tw.followedName' : 'tw.unfollowedName', { name }) : tr(on ? 'tw.followFailed' : 'tw.unfollowFailed', { name }), ok ? 'check_circle' : 'info');
        return ok;
      }, err => { noteFor(tr(on ? 'tw.followFailed' : 'tw.unfollowFailed', { name }), 'info'); throw err; }).finally(() => followUi.reset()),
      // Twitch's own panels (settings.js).
      // (through Twitch's own switch, so its menu and saved setting agree; if that fails, the player alone)
      // A chat setting changed in Settings' Chat tab: Twitch's own saved where Twitch keeps it,
      // readable name colors and the top supporters' line in StreamXR's storage.
      setChatSetting: (name, value) => {
        if (name === 'readable') ns.storage.set('twReadableColors', String(!!value));
        else if (name === 'leaderboard') ns.storage.set('twLeaderboard', String(!!value));
        else if (name === 'animFps') { if (ANIM_FPS.includes(+value)) ns.storage.set('twAnimFps', String(+value)); }
        else ns.twitchChat.saveSetting(name, value);
        chatSettings.reset();
      },
      setLowLatency: on => {
        lowLatency = !!on;
        page.setLowLatency(!!on).then(ok => { if (!ok) twitch.setLowLatency(!!on); }, () => twitch.setLowLatency(!!on)).finally(() => { lowLatency = null; });
      },
      signedIn: () => D().signedIn(),
      // The controls panel's site buttons: Points (its menu opened, or a row).
      extra: (id, itemId) => { if (id === 'points') pointsExtra(itemId); },
      // The floating note pressed: the "is live" note opens that stream; the bonus note claims it.
      note: id => {
        if (id === 'bonus') { bonus.until = 0; pointsExtra('claim'); return; }
        const s = liveNotes.shown;
        if (!s || id !== `live:${s.channel.login}`) return;
        page.navigate(`/${s.channel.login}`);
        liveNotes.shown = null;
      },
    };

    activeActions = actions;                             // (the controller buttons go through these too: a clip's rules)
    return { actions, state, ad: () => (last.it && last.it.blocked ? null : adNow()), poster, captions: () => [],
      site: { name: 'Twitch', panels: ns.twVr.panels, onControl } };
  }

  ns.twVr = ns.twVr || {};
  const provider = ns.twVr.provider = {
    name: 'Twitch',
    theme: M3_THEME,
    // The color themes (Settings → Appearance → Colors; the first is the default): "Twitch"
    // (Twitch's own dark look, as above) and "Material 3" (made from Twitch Purple alone).
    themes: [
      { id: 'twitch', label: () => tr('tw.theme.twitch'), theme: { ...M3_THEME, palette: TWITCH_PALETTE } },
      { id: 'material', label: () => tr('tw.theme.material'), theme: M3_THEME },
    ],
    // The video: Twitch's player's, while a stream or VOD is watched (a clip's own video can't
    // be drawn: docs/twitch.md, so a clip shows its picture and plays as its VOD instead).
    video: () => { const w = watchedNow(); return w && w.kind !== 'clip' ? twitch.video() : null; },
    logo: () => page.logo(),                    // the placeholder's logo while nothing plays
    info: () => {
      const v = provider.video();
      return { ok: true, title: document.title || '', projection: [], spherical: false, video: v && v.videoWidth ? `${v.videoWidth}x${v.videoHeight}` : null };
    },
    // Twitch streams and videos are flat: the cinema screen (the format menu still offers
    // side-by-side 3D for streams that are).
    detectFormat: () => ({ fmt: 'flat', isSpatial: false }),
    isPaused: () => twitch.isPaused(),
    // (in VR, through the session's actions: a clip keeps to its part)
    toggle: () => { if (activeActions) activeActions.toggle(); else if (provider.video()) twitch.toggle(); },
    seek: seconds => { if (twitch.isLive()) return; if (activeActions) activeActions.seekBy(seconds); else if (provider.video()) twitch.seekBy(seconds); },
    buffering: () => twitch.buffering(),
    onNavigate: fn => page.onNavigate(() => fn()),   // Twitch changes pages inside the page (raids too)
    session,
  };

  // Twitch in the site registry (core/page/sites.js): StreamXR picks this provider on
  // www.twitch.tv (only: m.twitch.tv is the phone site).
  ns.sites.register({ id: 'twitch', name: 'Twitch', hosts: ['www.twitch.tv'], provider });
})(globalThis.__streamxr = globalThis.__streamxr || {});
