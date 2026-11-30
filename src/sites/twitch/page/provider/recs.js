// Twitch's "More like this" panel (Queue style), right of the Safe Zone. What to watch next:
//   a live stream (or an offline channel): "Viewers Also Watch" (Twitch's own five
//     recommendations for this channel, read from what its page fetched: twitchBrowse
//     similar()) and "More in <category>" (the category's live streams, the most viewed first,
//     this one left out);
//   a VOD or a clip: "More from <channel>" (the channel's other videos, newest first).
// Picking a card opens it in Twitch's page (VR follows); a stream card's channel picture opens
// that channel in the Channel panel instead. Lists are read again when what's
// playing changes, and every 2 minutes. A panel controller: see panels.js.
//   frame.st used: watched, details (the provider's).
//   actions used: navigate(path).
(function (ns) {
  'use strict';

  const REFRESH_MS = 120000;
  const tr = (key, vars) => ns.i18n.t(key, vars);   // words in the interface language (strings-en.js)
  const B = () => ns.twitchBrowse, C = () => ns.twitchChannel, D = () => ns.twitchData;
  const short = n => ns.i18n.compactNumber(n);
  const clock = t => ns.vrPanelUI.formatTime(t);
  const ago = ms => (ms ? ns.i18n.timeAgo(new Date(ms).toISOString()) : '');
  const LIVE_FLAG = () => ({ text: tr('tw.channel.live'), bg: '#E91916', fg: '#FFFFFF', dot: true });

  // Cards: a live stream and a video.
  const streamCard = s => ({ title: s.title, thumb: s.preview, flags: [LIVE_FLAG()], corner: tr('tw.browse.viewers', { n: short(s.viewers) }),
    avatar: s.channel ? s.channel.avatar : '', avatarName: s.channel ? s.channel.name : '', avatarAction: !!s.channel,   // (the picture: the channel, in the Channel panel)
    lines: [{ text: [s.channel && s.channel.name, s.game && s.game.name].filter(Boolean).join('  ·  ') }, ...(s.tags && s.tags.length ? [{ pills: s.tags }] : [])] });
  const videoCard = v => ({ title: v.title, thumb: D().sized(v.thumb, 440, 248), corner: clock(v.length), flags: [],
    lines: [{ text: [ns.vrKit.viewsText(short(v.views)), ago(v.publishedAt)].filter(Boolean).join('  ·  ') }] });

  function create(host) {
    const { actions } = host;
    let tab = null, page = 0, ver = 0;
    // The lists for what's playing: { key, at, similar, category: { name, items }, videos, busy }.
    let lists = { key: '', at: -Infinity, similar: [], category: null, videos: [], busy: false, loaded: false };
    const bump = () => { ver++; };

    function load(w, d) {
      const key = w ? w.key : '';
      if (key !== lists.key) { lists = { key, at: -Infinity, similar: [], category: null, videos: [], busy: false, loaded: false }; tab = null; page = 0; }
      const now = performance.now(), L = lists;
      if (!w || !d || L.busy || now - L.at < REFRESH_MS) return;
      L.busy = true; L.at = now;
      const ch = d.channel, live = ch && ch.live;
      const jobs = [];
      if (d.kind === 'channel' && ch) {
        L.similar = B().similar(ch.login);
        const slug = live && live.game && live.game.slug;
        if (slug) jobs.push(B().category(slug, { sort: 'VIEWER_COUNT' }).then(r => { L.category = r ? { name: live.game.name, items: r.items.filter(s => s.channel && s.channel.login !== ch.login) } : null; }));
      } else {
        const login = (d.kind === 'vod' && d.vod && d.vod.channel && d.vod.channel.login) || (d.kind === 'clip' && d.clip && d.clip.channel && d.clip.channel.login);
        const current = d.kind === 'vod' && d.vod ? d.vod.id : null;
        if (login) jobs.push(C().videos(login, null, 'TIME').then(r => { L.videos = r.items.filter(v => v.id !== current); L.channelName = (d.vod && d.vod.channel && d.vod.channel.name) || (d.clip && d.clip.channel && d.clip.channel.name) || login; }));
      }
      Promise.all(jobs.map(j => j.catch(err => ns.log.warn('[streamxr] Twitch "More like this" unavailable:', err && err.message || err))))
        .then(() => { L.busy = false; L.loaded = true; bump(); });
    }

    let lastShown = { tab: null, items: [] };
    function model(frame) {
      const st = frame.st, w = st.watched || null, d = st.details || null;
      load(w, d);
      // (the page fetches "Viewers Also Watch" a moment after a channel opens: look again until it has)
      if (d && d.kind === 'channel' && d.channel && !lists.similar.length && frame.now - (lists.triedAt || 0) > 2000) {
        lists.triedAt = frame.now;                       // (at most every 2 s: it can walk the page's React tree)
        lists.similar = B().similar(d.channel.login);
        if (lists.similar.length) bump();
      }
      const tabs = [];
      if (lists.similar.length) tabs.push({ id: 'similar', label: tr('tw.recs.similar') });
      if (lists.category && lists.category.items.length) tabs.push({ id: 'category', label: tr('tw.recs.moreIn', { name: lists.category.name }) });
      if (lists.videos.length) tabs.push({ id: 'videos', label: tr('tw.recs.moreFrom', { name: lists.channelName || '' }) });
      const t = tabs.some(x => x.id === tab) ? tab : (tabs[0] ? tabs[0].id : null);
      const raw = t === 'similar' ? lists.similar : t === 'category' ? lists.category.items : t === 'videos' ? lists.videos : [];
      const perPage = host.perPage, pageCount = Math.max(1, Math.ceil(raw.length / perPage));
      page = Math.min(page, pageCount - 1);
      lastShown = { tab: t, items: raw };
      const items = raw.slice(page * perPage, page * perPage + perPage).map(t === 'videos' ? videoCard : streamCard);
      const loading = !!w && !lists.loaded;
      const m = { title: tr('tw.panel.recs'), tabs: tabs.length ? tabs : null, tab: t, items, page, pageCount, more: false, shape: null, body: null,
        emptyText: !w ? tr('tw.about.nothing') : loading ? tr('tw.loading') : tr('tw.recs.nothing'), now: frame.now / 1000 };
      return { model: m, key: `${ver}|${lists.key}|${t}|${page}|${tabs.map(x => x.label).join(',')}|${loading ? Math.floor(frame.now / 33) : ''}|${ns.i18n.version()}` };
    }

    function event(ev) {
      const v = ev.value;
      if (ev.type === 'tab') { tab = v; page = 0; }
      else if (ev.type === 'page') page = v === 'next' ? page + 1 : Math.max(0, page - 1);
      else if (ev.type === 'avatar') {                   // a card's channel picture: that channel in the Channel panel
        const it = lastShown.items[page * host.perPage + +v], c = host.panel('channel');
        if (it && it.channel && c && c.openChannel) c.openChannel(it.channel.login);
      } else if (ev.type === 'item') {
        const it = lastShown.items[page * host.perPage + +v];
        if (!it) return;
        if (lastShown.tab === 'videos') actions.navigate(`/videos/${it.id}`);
        else if (it.channel) actions.navigate(`/${it.channel.login}`);
      }
      bump();
    }

    return { model, event };
  }

  ns.twVr = ns.twVr || {};
  ns.twVr.recsPanel = { create };
})(globalThis.__streamxr = globalThis.__streamxr || {});
