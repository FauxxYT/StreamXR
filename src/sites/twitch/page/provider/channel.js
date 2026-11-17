// Twitch's "Channel" panel (Profile style), left of the Safe Zone: a channel's banner, picture,
// name (with the partner badge) and followers, Follow (it presses
// Twitch's own button: the playing channel's beside the stream, another's on its Videos page
// loaded in a hidden frame (twitchPage.followChannel: the stream playing isn't touched);
// unfollowing asks first), and tabs:
//   Home: the stream when it's live (else its latest video) as the big featured card.
//   Videos: pills Past broadcasts / Highlights / Uploads (newest first).
//   Clips: pills 24 hours / 7 days / 30 days / All time (most viewed first); a clip plays as
//     just the clip (the provider plays its part of its VOD).
//   Schedule: the next scheduled streams.
//   About: the description and facts (followers, team, partner / affiliate, socials).
// Each list starts with its first 30; on its last page, more come through Twitch's own page
// (twitchBrowse.moreFromPage). Picking a card opens it in Twitch's page (VR follows it). It shows the playing channel,
// following it to the next one while it shows that one. A panel controller: see panels.js.
// Extra call for the controls panel:
//   openChannel(login)  show another channel and open the panel (the Following panel's Channels,
//                       a chat message's person button)
//   showCurrent()   the channel name was clicked: fold the panel if it shows the playing
//                   channel, else open it on that channel
//   frame.st used: details (the provider's: its channel), following.
//   actions used: navigate(path), follow(), unfollow(), followChannel(login, name, on) (Promises of bool).
(function (ns) {
  'use strict';

  const tr = (key, vars) => ns.i18n.t(key, vars);   // words in the interface language (strings-en.js)
  const C = () => ns.twitchChannel, D = () => ns.twitchData;
  const TABS = ['home', 'videos', 'clips', 'schedule', 'about'];
  const PILLS = { videos: ['ARCHIVE', 'HIGHLIGHT', 'UPLOAD'], clips: ['LAST_DAY', 'LAST_WEEK', 'LAST_MONTH', 'ALL_TIME'] };
  const LIVE_FLAG = () => ({ text: tr('tw.channel.live'), bg: '#E91916', fg: '#FFFFFF', dot: true });
  const lang = () => ns.i18n.current();
  const whole = n => { try { return Number(n).toLocaleString(lang()); } catch (_) { return String(n); } };
  const short = n => ns.i18n.compactNumber(n);
  const clock = t => ns.vrPanelUI.formatTime(t);
  const ago = ms => (ms ? ns.i18n.timeAgo(new Date(ms).toISOString()) : '');
  const dateTime = ms => { try { return new Date(ms).toLocaleString(lang(), { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); } catch (_) { return ''; } };

  // A video and a clip as the shell's cards.
  const videoCard = v => ({ title: v.title, thumb: D().sized(v.thumb, 440, 248), corner: clock(v.length), flags: [],
    lines: [{ text: [ns.vrKit.viewsText(short(v.views)), ago(v.publishedAt)].filter(Boolean).join('  ·  ') }] });
  const clipCard = c => ({ title: c.title, thumb: c.thumb, corner: clock(c.length), flags: [],
    lines: [{ text: [ns.vrKit.viewsText(short(c.views)), c.clipper ? tr('tw.channel.clippedBy', { name: c.clipper }) : ''].filter(Boolean).join('  ·  ') }] });

  function create(host) {
    const { actions } = host;
    const perPage = host.perPage;
    let login = null, chan = null, error = '';             // the channel shown, its details (twitch-channel.js channel())
    let tab = 'home', pill = { videos: 'ARCHIVE', clips: 'LAST_WEEK' }, page = 0, scroll = 0;
    let lists = new Map();                                 // `${tab}:${pill}` -> { items (raw), loading, error }
    let latest;                                            // Home without a live stream: the newest video (undefined: not asked, null: loading, false: none)
    let schedule;                                          // the schedule (undefined: not asked)
    let followBusy = false, ver = 0, followedLogin = null; // followedLogin: the channel it follows while it shows the playing one
    let otherFollow = null;                               // another channel shown: { login, on } (whether you follow it), once read
    const bump = () => { ver++; };

    // Show channel `l` (its details from `known` when the provider has them already).
    function show(l, known) {
      l = String(l || '').toLowerCase();
      if (!l || l === login) return;
      login = l; chan = known || null; error = ''; lists = new Map(); latest = undefined; schedule = undefined; page = 0; scroll = 0; bump();
      otherFollow = null;                                // (another channel's follow state: read when it's shown)
      if (ns.twitchData.signedIn()) ns.twitchPage.isFollowing(l).then(on => { if (login === l && on != null) { otherFollow = { login: l, on }; bump(); } }, () => {});
      if (!chan) C().channel(l).then(c => { if (login === l) { chan = c; if (!c) error = tr('tw.channel.notFound'); bump(); } },
        err => { if (login === l) { error = tr('tw.channel.error'); bump(); ns.log.warn('[streamxr] Twitch channel unavailable:', err && err.message || err); } });
    }
    const currentChannel = st => (st.details && st.details.channel) || null;
    function openCurrent(st) { const c = currentChannel(st); if (c) { followedLogin = c.login; show(c.login, c); } }

    // The list for a tab and pill: its first 30, then (on its last page) more through
    // Twitch's own page (twitchBrowse.moreFromPage: the page moves to the channel's Videos or
    // Clips while the stream plays on in Twitch's mini player).
    function listFor(t, p) {
      const k = `${t}:${p}`;
      let x = lists.get(k);
      if (x || !login) return x || { items: [], loading: true };
      const l = login;
      x = { items: [], loading: true, error: '', more: false, kind: t, opts: t === 'videos' ? { login: l, type: p } : { login: l, period: p } };
      lists.set(k, x);
      const load = t === 'videos' ? C().videos(l, p, 'TIME') : C().clips(l, p);
      load.then(r => { x.items = r.items; x.more = !!r.more; }, err => { x.error = tr('tw.channel.error'); ns.log.warn('[streamxr] Twitch list unavailable:', err && err.message || err); })
        .then(() => { x.loading = false; if (login === l) bump(); });
      return x;
    }
    // The next batch (new ones added by id); no answer from the page: the list stops there.
    function loadMore(x) {
      if (x.loading || !x.more) return;
      const l = login;
      x.loading = true; bump();
      ns.twitchBrowse.moreFromPage(x.kind, x.opts).then(r => {
        if (!r) { x.more = false; return; }
        const seen = new Set(x.items.map(it => it.id)), fresh = r.items.filter(it => it && !seen.has(it.id));
        x.items = x.items.concat(fresh);
        x.more = r.more && fresh.length > 0;
      }, err => { x.more = false; ns.log.warn('[streamxr] Twitch "load more" failed:', err && err.message || err); })
        .then(() => { x.loading = false; if (login === l) bump(); });
    }
    function loadLatest() {
      if (latest !== undefined || !login) return;
      const l = login; latest = null;
      C().videos(l, null, 'TIME').then(r => { if (login === l) { latest = r.items[0] || false; bump(); } }, () => { if (login === l) { latest = false; bump(); } });
    }
    function loadSchedule() {
      if (schedule !== undefined || !login) return;
      const l = login; schedule = null;
      C().schedule(l).then(s => { if (login === l) { schedule = s.filter(x => x.start && x.start > Date.now() - 3600000); bump(); } }, () => { if (login === l) { schedule = []; bump(); } });
    }

    let lastSt = {}, shownItems = [];
    function model(frame) {
      // (while a follow is under way the panels don't fade: the button shows when it's done; this
      // runs only while the panel shows, so hiding them yourself still works)
      if (followBusy) host.reveal();
      const st = lastSt = frame.st, cur = currentChannel(st);
      if (!login && cur) openCurrent(st);
      // (showing the playing channel: follow it to the next one, e.g. after a raid)
      if (cur && followedLogin && login === followedLogin && cur.login !== login) openCurrent(st);
      if (cur && login === cur.login && cur !== chan && chan) { chan = cur; }   // (fresher details from the provider)
      const pills = PILLS[tab] ? PILLS[tab].map(id => ({ id, label: tr(`tw.channel.pill.${id}`) })) : [];
      let items = [], featured = null, body = null, loading = !chan && !error, emptyText = error || tr('tw.channel.nothing');
      let listNow = null;                                  // (Videos or Clips: the list shown)
      if (chan && tab === 'home') {
        const s = chan.live;
        if (s) featured = { thumb: D().previewOf(chan.login, 640, 360), flags: [LIVE_FLAG()], kicker: tr('tw.channel.liveNow'), title: s.title,
          stats: [s.game && s.game.name, ns.vrKit.viewsText(whole(s.viewers), true)].filter(Boolean).join('  ·  '), description: '' };
        else {
          loadLatest();
          if (latest) featured = { thumb: D().sized(latest.thumb, 640, 360), flags: [], kicker: tr('tw.channel.latest'), title: latest.title,
            stats: [ns.vrKit.viewsText(short(latest.views)), ago(latest.publishedAt), clock(latest.length)].filter(Boolean).join('  ·  '), description: '' };
          else { loading = latest === null; emptyText = tr('tw.channel.noVideos'); }
        }
      } else if (chan && (tab === 'videos' || tab === 'clips')) {
        const x = listFor(tab, pill[tab]);
        shownItems = x.items;
        listNow = x;
        items = x.items.slice(page * perPage, page * perPage + perPage).map(tab === 'videos' ? videoCard : clipCard);
        loading = x.loading; emptyText = x.error || (tab === 'videos' ? tr('tw.channel.noVideos') : tr('tw.channel.noClips'));
      } else if (chan && tab === 'schedule') {
        loadSchedule();
        body = { kind: 'page', loading: schedule === null || schedule === undefined, emptyText: tr('tw.channel.noSchedule'), facts: [],
          text: (schedule || []).map(s => `${dateTime(s.start)}\n${[s.title, s.categories.join(', ')].filter(Boolean).join('  ·  ')}`).join('\n\n') };
      } else if (chan && tab === 'about') {
        body = { kind: 'page', loading: false, emptyText: tr('tw.channel.noAbout'), text: chan.description || '',
          facts: [{ label: tr('tw.channel.followersLabel'), value: whole(chan.followers) },
            ...(chan.team ? [{ label: tr('tw.channel.team'), value: chan.team }] : []),
            ...(chan.partner || chan.affiliate ? [{ label: tr('tw.channel.status'), value: tr(chan.partner ? 'tw.channel.partner' : 'tw.channel.affiliate') }] : []),
            ...(chan.socials || []).map(s => ({ label: s.title || s.name, value: s.url }))] };
      }
      const pageCount = Math.max(1, Math.ceil(((tab === 'videos' || tab === 'clips') ? shownItems.length : 0) / perPage));
      page = Math.min(page, pageCount - 1);
      if (listNow && page >= pageCount - 1 && listNow.items.length) loadMore(listNow);   // (on the last page: the next batch)
      // Follow: the channel playing through its own button beside the stream; another channel
      // (signed in, once whether you follow it is known) through its Videos page's button.
      const playing = !!(chan && cur && chan.login === cur.login);
      const following = playing ? st.following : otherFollow && otherFollow.login === login ? otherFollow.on : null;
      const canFollow = !!chan && following != null && (playing || ns.twitchData.signedIn());
      const m = {
        header: chan ? { title: chan.name, badge: chan.partner ? 'twitchPartner' : null, avatar: chan.avatar, banner: chan.banner || chan.offlineImage,
          stats: tr('tw.followers', { n: short(chan.followers) }) } : null,
        loadingTitle: tr('tw.loading'),
        action: canFollow ? (followBusy ? { id: 'follow', look: 'busy', label: '…' }
          : following ? { id: 'follow', look: 'secondary', label: tr('tw.following') } : { id: 'follow', look: 'primary', label: tr('tw.follow') }) : null,
        iconAction: null,
        tabs: TABS.map(id => ({ id, label: tr(`tw.channel.${id}`) })), tab, pills, pill: pill[tab] || '',
        search: false, field: null,
        items, page, pageCount, more: !!(listNow && listNow.more), loading: loading && !items.length, emptyText,
        featured, body, scroll, now: frame.now / 1000,
      };
      const spinning = (body && body.loading) || (m.loading && !featured);
      return { model: m, key: `${ver}|${login}|${tab}|${pill[tab] || ''}|${page}|${canFollow}|${following}|${followBusy}|${Math.round(scroll)}|${chan && chan.live ? chan.live.viewers : ''}|${spinning ? Math.floor(frame.now / 33) : ''}|${ns.i18n.version()}` };
    }

    function afterDraw() { scroll = host.style.shownScroll(); }   // (a scrolling page: where the style clamped it)

    // Follow / Unfollow through the provider (Twitch's own button); unfollowing asks first.
    // (another channel: through its Videos page, actions.followChannel; its state read again after)
    function clickFollow() {
      if (followBusy || !chan) return;
      const cur = currentChannel(lastSt), playing = !!(cur && chan.login === cur.login), l = login, c = chan;
      const on = playing ? !!lastSt.following : !!(otherFollow && otherFollow.on);
      const go = () => {
        followBusy = true; bump();
        const run = playing ? (on ? actions.unfollow() : actions.follow()) : actions.followChannel(c.login, c.name, !on);
        Promise.resolve(run).catch(() => {}).then(() => {
          followBusy = false; bump();
          // (the Following panel's lists: read again once Twitch has it, a moment later)
          ns.twitchData.sleep(1500).then(() => { const f = host.panel('following'); if (f && f.refresh) f.refresh(); });
          if (!playing) ns.twitchPage.isFollowing(l).then(now => { if (login === l && now != null) { otherFollow = { login: l, on: now }; bump(); } }, () => {});
        });
      };
      if (!on) { go(); return; }
      Promise.resolve(host.confirm({ title: tr('tw.unfollowName', { name: chan ? chan.name : '' }), confirm: tr('tw.unfollow') })).then(yes => { if (yes) go(); });
    }

    function event(ev) {
      const v = ev.value;
      if (ev.type === 'tab') { tab = v; page = 0; scroll = 0; }
      else if (ev.type === 'pill') { pill[tab] = v; page = 0; }
      else if (ev.type === 'page') page = v === 'next' ? page + 1 : Math.max(0, page - 1);
      else if (ev.type === 'action' && v === 'follow') clickFollow();
      else if (ev.type === 'featured' && chan) {
        if (chan.live) actions.navigate(`/${chan.login}`);
        else if (latest) actions.navigate(`/videos/${latest.id}`);
      } else if (ev.type === 'item') {
        const it = shownItems[page * perPage + +v];
        if (!it) return;
        if (tab === 'videos') actions.navigate(`/videos/${it.id}`);
        else if (tab === 'clips' && chan) actions.navigate(`/${chan.login}/clip/${it.slug}`);   // (plays as just the clip: the provider)
      } else if (ev.type === 'scroll') scroll = Math.max(0, Math.min(host.style.maxScroll(), v));
      bump();
    }

    // The channel name on the controls panel: fold the panel if it shows the playing channel,
    // else show that channel and open the panel.
    function showCurrent() {
      const cur = currentChannel(lastSt);
      if (host.isOpen() && cur && login === cur.login) { host.close(); return; }
      if (cur) { followedLogin = cur.login; show(cur.login, cur); }
      host.open();
    }

    // Another channel picked elsewhere (the Following panel's Channels): show it and open the
    // panel (it no longer follows the playing channel until the channel name is clicked).
    function openChannel(l) {
      if (!l) return;
      followedLogin = null;
      show(l);
      host.open();
    }

    return { model, event, afterDraw, showCurrent, openChannel, opened: () => { if (!login) openCurrent(lastSt); } };
  }

  ns.twVr = ns.twVr || {};
  ns.twVr.channelPanel = { create };
})(globalThis.__streamxr = globalThis.__streamxr || {});
