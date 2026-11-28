// Twitch's "Following" panel (Catalog style), right of the Safe Zone, while you're signed in
// (its registration's `available`). Tabs:
//   Live: your followed channels streaming now (stream cards; opens the stream; a card's
//     channel picture opens the channel in the Channel panel, as on Videos).
//   Videos: the newest videos of the channels you follow (opens the video).
//   Categories: the categories you follow that are live (box art; opens it in Browse).
//   Channels: the channels you follow, the most recent first (round pictures; opens the
//     Channel panel on that channel), with how many in the note.
//   Notifications: the bell's list (the newest first; unread ones marked); one leading to a
//     Twitch page opens it there (other sites can't open in VR).
// Each list is read when its tab shows and again after a minute (the page's saved queries for
// the first four: twitchBrowse.followed*). A panel controller: see panels.js.
//   actions used: navigate(path).
(function (ns) {
  'use strict';

  const REFRESH_MS = 60000;
  const TABS = ['live', 'videos', 'categories', 'channels', 'notifications'];
  const tr = (key, vars) => ns.i18n.t(key, vars);   // words in the interface language (strings-en.js)
  const B = () => ns.twitchBrowse, D = () => ns.twitchData;
  const short = n => ns.i18n.compactNumber(n);
  const clock = t => ns.vrPanelUI.formatTime(t);
  const ago = ms => (ms ? ns.i18n.timeAgo(new Date(ms).toISOString()) : '');
  const LIVE_FLAG = () => ({ text: tr('tw.channel.live'), bg: '#E91916', fg: '#FFFFFF', dot: true });

  // Cards for each list.
  const CARDS = {
    live: s => ({ title: s.title, thumb: s.preview, flags: [LIVE_FLAG()], corner: tr('tw.browse.viewers', { n: short(s.viewers) }),
      avatar: s.channel ? s.channel.avatar : '', avatarName: s.channel ? s.channel.name : '', avatarAction: !!s.channel,   // (the picture: the channel, in the Channel panel)
      lines: [{ text: [s.channel && s.channel.name, s.game && s.game.name].filter(Boolean).join('  ·  ') }, ...(s.tags.length ? [{ pills: s.tags }] : [])] }),
    videos: v => ({ title: v.title, thumb: D().sized(v.thumb, 440, 248), corner: clock(v.length), flags: [], avatar: v.channel ? v.channel.avatar : '', avatarName: v.channel ? v.channel.name : '', avatarAction: !!(v.channel && v.channel.login),
      lines: [{ text: [v.channel && v.channel.name, ns.vrKit.viewsText(short(v.views)), ago(v.publishedAt)].filter(Boolean).join('  ·  ') }] }),
    categories: g => ({ title: g.name, thumb: g.boxArt, flags: [], lines: [{ text: ns.vrKit.viewsText(short(g.viewers), true) }] }),
    channels: c => ({ title: c.name, thumb: c.avatar, fit: 'round', flags: [], lines: [{ text: c.followedAt ? tr('tw.following.since', { ago: ago(c.followedAt) }) : '' }] }),
    notifications: n => ({ title: n.text, thumb: n.image, fit: 'contain', flags: n.read ? [] : [{ text: tr('tw.following.new'), bg: '#9147FF', fg: '#FFFFFF' }],
      lines: [{ text: ago(n.at) }], inert: !twitchPath(n.url) }),
  };
  // A Twitch page's path from a notification's link (null for another site).
  function twitchPath(url) {
    try { const u = new URL(url); return /(^|\.)twitch\.tv$/.test(u.hostname) ? u.pathname + u.search : null; } catch (_) { return null; }
  }

  function create(host) {
    const { actions } = host;
    let tab = 'live', page = 0, ver = 0;
    const lists = new Map();                           // tab -> { items, total, loading, error, at }
    const bump = () => { ver++; };

    function listFor(t) {
      let x = lists.get(t);
      if (x && (x.loading || performance.now() - x.at < REFRESH_MS)) return x;
      const old = x;
      x = { items: old ? old.items : [], total: old ? old.total : 0, loading: true, error: '', at: performance.now() };
      lists.set(t, x);
      const load = t === 'live' ? B().followedLive() : t === 'videos' ? B().followedVideos() : t === 'categories' ? B().followedCategories()
        : t === 'channels' ? B().followedChannels().then(r => { x.total = r.total; return r.items; }) : B().notifications();
      load.then(items => { x.items = items.filter(Boolean); }, err => {
        if (!x.items.length) x.error = tr('tw.browse.error');
        ns.log.warn('[streamxr] Twitch Following list unavailable:', err && err.message || err);
      }).then(() => { x.loading = false; x.at = performance.now(); bump(); });
      return x;
    }

    let lastItems = [];
    function model(frame) {
      const x = listFor(tab), cats = tab === 'categories';
      const perPage = host.style.perPageFor ? host.style.perPageFor(cats ? 'portrait' : null) : host.perPage;
      lastItems = x.items;
      const pageCount = Math.max(1, Math.ceil(x.items.length / perPage));
      page = Math.min(page, pageCount - 1);
      const m = {
        title: tr('tw.panel.following'), tabs: TABS.map(id => ({ id, label: tr(`tw.following.${id}`) })), tab, pills: [], pill: null,
        note: tab === 'channels' && x.total ? tr('tw.following.count', { n: x.total }) : '',
        items: x.items.slice(page * perPage, page * perPage + perPage).map(CARDS[tab]), page, pageCount, more: false,
        loading: x.loading && !x.items.length, now: frame.now / 1000,
        emptyText: x.loading ? tr('tw.loading') : x.error || tr(`tw.following.empty.${tab}`),
        shape: cats ? 'portrait' : null, body: null,
      };
      return { model: m, key: `${ver}|${tab}|${page}|${m.loading ? Math.floor(frame.now / 33) : ''}|${ns.i18n.version()}` };
    }

    function event(ev) {
      const v = ev.value;
      if (ev.type === 'tab') { tab = v; page = 0; }
      else if (ev.type === 'page') page = v === 'next' ? page + 1 : Math.max(0, page - 1);
      else if (ev.type === 'avatar') {                   // a card's channel picture: that channel in the Channel panel
        const it = lastItems[page * host.perPage + +v], login = it && it.channel && it.channel.login, c = host.panel('channel');
        if (login && c && c.openChannel) c.openChannel(login);
      } else if (ev.type === 'item') {
        const cats = tab === 'categories', perPage = host.style.perPageFor ? host.style.perPageFor(cats ? 'portrait' : null) : host.perPage;
        const it = lastItems[page * perPage + +v];
        if (!it) return;
        if (tab === 'live' && it.channel) actions.navigate(`/${it.channel.login}`);
        else if (tab === 'videos') actions.navigate(`/videos/${it.id}`);
        else if (tab === 'categories') { const b = host.panel('browse'); if (b && b.openCategory) b.openCategory(it.slug, it.name); }
        else if (tab === 'channels') { const c = host.panel('channel'); if (c && c.openChannel) c.openChannel(it.login); }
        else if (tab === 'notifications') { const p = twitchPath(it.url); if (p) actions.navigate(p); }
      }
      bump();
    }

    // Read every list again on its next showing (a follow or unfollow elsewhere changed them).
    function refresh() { for (const x of lists.values()) if (!x.loading) x.at = -Infinity; bump(); }

    return { model, event, refresh };
  }

  ns.twVr = ns.twVr || {};
  ns.twVr.followingPanel = { create };
})(globalThis.__streamxr = globalThis.__streamxr || {});
