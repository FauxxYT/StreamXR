// Twitch's "Browse" panel (Catalog style), right of the Safe Zone. Tabs:
//   Categories: the categories by viewers as box-art cards (3:4), with Twitch's category
//     tags as pills (All first); picking one opens it as a third tab named after it.
//   Live Channels: live streams across Twitch, with a Sort and a Language dropdown at the pills
//     row's right end; a tag picked in the About panel shows as a pill (All clears it).
//   <a category>: its live streams, with the same Sort and Language; its viewers and
//     followers in the note.
// A stream card: its preview, LIVE and the viewers on it, the channel's picture beside the
// title, the channel's name and the stream's tags as small pills; picking one opens it in
// Twitch's page (VR follows). Each list starts with its first 30; on its last page, more come
// through Twitch's own page (twitchBrowse.moreFromPage: the page moves to that list while the
// stream plays on in Twitch's mini player); a language filter or a category tag (which
// Twitch's page can't show from its address) stays at 30. A panel controller: see panels.js. Extra calls:
//   openCategory(slug, name)   open the panel on a category (the About panel's category)
//   openTag(tag)               open Live Channels filtered by a stream tag (About's tags)
//   actions used: navigate(path).
(function (ns) {
  'use strict';

  const tr = (key, vars) => ns.i18n.t(key, vars);   // words in the interface language (strings-en.js)
  const B = () => ns.twitchBrowse, D = () => ns.twitchData;
  const SORTS = ['RELEVANCE', 'VIEWER_COUNT', 'VIEWER_COUNT_ASC', 'RECENT'];
  const LANGUAGES = ['', 'en', 'es', 'pt', 'de', 'fr', 'it', 'ja', 'ko', 'ru', 'zh', 'tr', 'pl', 'ar'];
  const MAX_TAG_PILLS = 16;                          // category tags shown as pills (Twitch has about 40)
  const lang = () => ns.i18n.current();
  const short = n => ns.i18n.compactNumber(n);
  const whole = n => { try { return Number(n).toLocaleString(lang()); } catch (_) { return String(n); } };
  // A language's name in the interface language ("English", "Español" for a Spanish interface).
  function languageName(code) {
    if (!code) return tr('tw.browse.allLanguages');
    try { const n = new Intl.DisplayNames([lang()], { type: 'language' }).of(code); return n ? n.charAt(0).toUpperCase() + n.slice(1) : code; } catch (_) { return code; }
  }
  const LIVE_FLAG = () => ({ text: tr('tw.channel.live'), bg: '#E91916', fg: '#FFFFFF', dot: true });

  // The shell's cards: a live stream (16:9) and a category (box art, 3:4).
  function streamCard(s, withGame = true) {
    return { title: s.title, thumb: s.preview, flags: [LIVE_FLAG()], corner: tr('tw.browse.viewers', { n: short(s.viewers) }),
      avatar: s.channel ? s.channel.avatar : '', avatarName: s.channel ? s.channel.name : '',
      lines: [{ text: [s.channel && s.channel.name, withGame && s.game && s.game.name].filter(Boolean).join('  ·  ') }, ...(s.tags.length ? [{ pills: s.tags }] : [])] };
  }
  const categoryCard = g => ({ title: g.name, thumb: g.boxArt, flags: [], lines: [{ text: ns.vrKit.viewsText(short(g.viewers), true) }] });

  function create(host) {
    const { actions } = host;
    let tab = 'categories';                          // 'categories' | 'live' | 'category'
    let tags = null;                                 // Twitch's category tags ([{ id, name }]), once loaded
    let tagPill = 'all';                             // Categories: the tag pill chosen (its id, or 'all')
    let liveTag = '';                                // Live Channels: a stream tag to filter by ('' none)
    let sort = 'RELEVANCE', language = '';           // Live Channels' and a category's choices
    let opened = null;                               // the category opened: { slug, name }
    let menuAsked = { control: null, at: -Infinity }; // (the shell asks for an open menu every frame: which, and when)
    let page = 0, ver = 0;
    const lists = new Map();                         // a list's key -> { items, loading, error, extra }
    const bump = () => { ver++; };

    // The list shown now, loaded once per key (tab, filters).
    function keyNow() {
      if (tab === 'categories') return `cat:${tagPill}`;
      if (tab === 'live') return `live:${sort}:${language}:${liveTag}`;
      return `game:${opened ? opened.slug : ''}:${sort}:${language}`;
    }
    function listNow() {
      const k = keyNow();
      let x = lists.get(k);
      if (x) return x;
      // (kind and opts: what "load more" asks Twitch's page for: twitchBrowse.moreFromPage)
      const opts = { sort, languages: language ? [language] : [], tags: liveTag ? [liveTag] : [], tagIds: tab === 'categories' && tagPill !== 'all' ? [tagPill] : [],
        slug: opened ? opened.slug : '' };
      x = { items: [], loading: true, error: '', extra: null, more: false, kind: tab === 'categories' ? 'categories' : tab === 'live' ? 'live' : 'category', opts };
      lists.set(k, x);
      const load = tab === 'categories' ? B().categories(opts.tagIds)
        : tab === 'live' ? B().streams(opts)
          : B().category(opened.slug, { sort, languages: opts.languages }).then(r => (r ? { items: r.items, more: r.more, extra: r } : { items: [] }));
      load.then(r => { x.items = r.items.filter(Boolean); x.more = !!r.more; x.extra = r.extra || null; },
        err => { x.error = tr('tw.browse.error'); ns.log.warn('[streamxr] Twitch browse list unavailable:', err && err.message || err); })
        .then(() => { x.loading = false; bump(); });
      return x;
    }
    // Near a list's end: the next batch through Twitch's page (one at a time); new ones added
    // (by id: the page's order can differ from the first 30's). No answer (a filter the page
    // can't show, or it didn't answer): the list stops where it is.
    function loadMore(x) {
      if (x.loading || !x.more) return;
      x.loading = true; bump();
      B().moreFromPage(x.kind, x.opts).then(r => {
        if (!r) { x.more = false; return; }
        const seen = new Set(x.items.map(it => it.id));
        const fresh = r.items.filter(it => it && !seen.has(it.id));
        x.items = x.items.concat(fresh);
        x.more = r.more && fresh.length > 0;
      }, err => { x.more = false; ns.log.warn('[streamxr] Twitch "load more" failed:', err && err.message || err); })
        .then(() => { x.loading = false; bump(); });
    }
    function loadTags() {
      if (tags) return;
      tags = [];
      B().categoryTags('').then(t => { tags = t; bump(); }, () => {});
    }

    let lastItems = [];
    function model(frame) {
      loadTags();
      const x = listNow(), perPage = host.style.perPageFor ? host.style.perPageFor(tab === 'categories' ? 'portrait' : null) : host.perPage;
      lastItems = x.items;
      const pageCount = Math.max(1, Math.ceil(x.items.length / perPage));
      page = Math.min(page, pageCount - 1);
      if (page >= pageCount - 1 && x.items.length) loadMore(x);      // (on the last page: the next batch)
      const tabs = [{ id: 'categories', label: tr('tw.browse.categories') }, { id: 'live', label: tr('tw.browse.live') },
        ...(opened ? [{ id: 'category', label: opened.name }] : [])];
      // (a chip's menu is open while the shell keeps asking for it: that chip shows tonal)
      const choiceOpen = performance.now() - menuAsked.at < 150 && /^choice:/.test(menuAsked.control || '') ? menuAsked.control.slice(7) : null;
      let pills = [], pill = null, note = '', choices = [];
      if (tab === 'categories') {
        pills = [{ id: 'all', label: tr('tw.browse.all') }, ...(tags || []).slice(0, MAX_TAG_PILLS).map(t => ({ id: t.id, label: t.name }))];
        pill = tagPill;
      } else {
        choices = [{ id: 'sort', label: tr(`tw.browse.sort.${sort}`) }, { id: 'language', label: languageName(language) }];
        if (tab === 'live') { pills = [{ id: 'all', label: tr('tw.browse.all') }, ...(liveTag ? [{ id: 'tag', label: liveTag }] : [])]; pill = liveTag ? 'tag' : 'all'; }
        else if (x.extra) note = [ns.vrKit.viewsText(short(x.extra.category.viewers), true), tr('tw.followers', { n: short(x.extra.followers) })].join('  ·  ');
      }
      const items = x.items.slice(page * perPage, page * perPage + perPage).map(tab === 'categories' ? categoryCard : s => streamCard(s, tab !== 'category'));   // (in a category, not its name again)
      const m = {
        title: tr('tw.panel.browse'), tabs, tab, pills, pill, note, choices, choiceOpen,
        items, page, pageCount, more: x.more, loading: x.loading, now: frame.now / 1000,
        emptyText: x.loading ? tr('tw.loading') : x.error || tr('tw.browse.nothing'),
        shape: tab === 'categories' ? 'portrait' : null, body: null,
      };
      return { model: m, key: `${ver}|${keyNow()}|${page}|${choiceOpen}|${(tags || []).length}|${x.loading && !items.length ? Math.floor(frame.now / 33) : ''}|${ns.i18n.version()}` };
    }

    // The Sort and Language menus (under their chips).
    function menu(control) {
      menuAsked = { control, at: performance.now() };
      if (control === 'choice:sort') return { items: SORTS.map(s => ({ id: s, text: tr(`tw.browse.sort.${s}`), on: s === sort })) };
      if (control === 'choice:language') return { items: LANGUAGES.map(l => ({ id: l || 'all', text: languageName(l), on: l === language })), width: 360 };
      return null;
    }

    function event(ev) {
      const v = ev.value;
      if (ev.type === 'tab') { tab = v; page = 0; host.closeMenu(); }
      else if (ev.type === 'pill') {
        if (tab === 'categories') tagPill = v;
        else if (tab === 'live' && v === 'all') liveTag = '';
        page = 0;
      } else if (ev.type === 'choice') {
        host.openMenu(`choice:${v}`, { below: true });                // (pressed again: it closes)
      } else if (ev.type === 'menu') {
        if (ev.menu === 'choice:sort') sort = v;
        else if (ev.menu === 'choice:language') language = v === 'all' ? '' : v;
        page = 0;
      } else if (ev.type === 'page') page = v === 'next' ? page + 1 : Math.max(0, page - 1);
      else if (ev.type === 'item') {
        const perPage = host.style.perPageFor ? host.style.perPageFor(tab === 'categories' ? 'portrait' : null) : host.perPage;
        const it = lastItems[page * perPage + +v];
        if (!it) return;
        if (tab === 'categories') openCategory(it.slug, it.name);
        else if (it.channel) actions.navigate(`/${it.channel.login}`);
      }
      bump();
    }

    // Open on a category, or on Live Channels filtered by a stream tag (from the About panel).
    function openCategory(slug, name) {
      if (!slug) return;
      opened = { slug, name: name || slug }; tab = 'category'; page = 0;
      host.open(); bump();
    }
    function openTag(tag) {
      if (!tag) return;
      liveTag = tag; tab = 'live'; page = 0;
      host.open(); bump();
    }


    return { model, event, menu, openCategory, openTag };
  }

  ns.twVr = ns.twVr || {};
  ns.twVr.browsePanel = { create };
})(globalThis.__streamxr = globalThis.__streamxr || {});
