// Twitch's "Browse" panel (Catalog style), right of the Safe Zone. Tabs:
//   Categories: the categories by viewers as box-art cards (3:4), with Twitch's category
//     tags as pills (All first; the rest in an All tags menu at the row's right end); picking a
//     category opens it as a third tab named after it.
//   Live Channels: live streams across Twitch, with a Sort and a Language dropdown at the pills
//     row's right end, and Search tags (the pills row becomes a field: the VR keyboard types
//     into it, Twitch's matching stream tags drop down under it; picking one filters the list);
//     a tag picked there or in the About panel shows as a pill (All clears it).
//   Games, IRL, Music & DJs, Creative, Esports: Twitch's vertical pages, read from Twitch's
//     own page (twitchBrowse.vertical: the page opens it, the stream playing on in its mini
//     player; read again after 5 minutes): their shelves as pills ("Recommended IRL
//     Categories", "Just Chatting", "ASMR" …), each shelf's cards (box art for a shelf of
//     categories, which opens one; stream cards otherwise).
//   <a category>: its live streams, with the same Sort, Language and Tags, and an All pill (a
//     tag picked shows beside it); the tab reads its name and how many watch ("Just Chatting ·
//     1.2M watching").
// A stream card: its preview, LIVE and the viewers on it, the channel's picture beside the
// title (a button of its own: that channel in the Channel panel),
// the channel's name and the stream's tags as small pills; picking one opens it in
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
      avatar: s.channel ? s.channel.avatar : '', avatarName: s.channel ? s.channel.name : '', avatarAction: !!s.channel,   // (the picture: the channel, in the Channel panel)
      lines: [{ text: [s.channel && s.channel.name, withGame && s.game && s.game.name].filter(Boolean).join('  ·  ') }, ...(s.tags.length ? [{ pills: s.tags }] : [])] };
  }
  const categoryCard = g => ({ title: g.name, thumb: g.boxArt, flags: [], lines: [{ text: ns.vrKit.viewsText(short(g.viewers), true) }] });

  function create(host) {
    const { actions } = host;
    let tab = 'categories';                          // 'categories' | 'live' | 'category'
    let tags = null;                                 // Twitch's category tags ([{ id, name }]), once loaded
    let tagPill = 'all';                             // Categories: the tag pill chosen (its id, or 'all')
    let liveTag = '';                                // Live Channels: a stream tag to filter by ('' none)
    let catTag = '';                                 // a category: a stream tag to filter its streams by ('' none)
    // Searching stream tags (Live Channels or a category: the field in the pills row, the VR
    // keyboard typing into it): { text, focused, suggestions, suggestFor, asked, typedAt } | null.
    let tagSearch = null;
    let sort = 'RELEVANCE', language = '';           // Live Channels' and a category's choices
    let opened = null;                               // the category opened: { slug, name }
    let menuAsked = { control: null, at: -Infinity }; // (the shell asks for an open menu every frame: which, and when)
    let page = 0, ver = 0;
    const lists = new Map();                         // a list's key -> { items, loading, error, extra }
    const bump = () => { ver++; };
    // The vertical pages (Games, IRL …: tabs 'v:<slug>'): slug -> { loading, data (twitchBrowse
    // vertical()), error, at }; and the shelf chosen in each (its index: a pill).
    const verticals = new Map(), shelfOf = new Map();
    const VERTICAL_REFRESH_MS = 5 * 60000;
    const verticalSlug = () => (tab.startsWith('v:') ? tab.slice(2) : null);
    // Twitch's page does one thing at a time for VR (a vertical page, a "load more").
    let pageQueue = Promise.resolve();
    const onPage = task => (pageQueue = pageQueue.then(task, task));

    // A vertical's shelf shown now, as a list: its items (6 or so; no more pages).
    function verticalList(slug) {
      let v = verticals.get(slug);
      if (!v || (!v.loading && performance.now() - v.at > VERTICAL_REFRESH_MS)) {
        v = { loading: true, data: v ? v.data : null, error: '', at: performance.now() };
        verticals.set(slug, v);
        const mine = v;
        onPage(() => B().vertical(slug)).then(d => { if (d) mine.data = d; else if (!mine.data) mine.error = tr('tw.browse.error'); },
          err => { if (!mine.data) mine.error = tr('tw.browse.error'); ns.log.warn('[streamxr] Twitch vertical page unavailable:', err && err.message || err); })
          .then(() => { mine.loading = false; mine.at = performance.now(); bump(); });
      }
      const shelves = v.data ? v.data.shelves : [], i = Math.min(shelfOf.get(slug) || 0, Math.max(0, shelves.length - 1)), s = shelves[i];
      return { items: s ? s.items : [], loading: v.loading && !v.data, error: v.error, more: false, kind: s ? s.kind : 'streams', vertical: v, shelf: i };
    }
    // Is the list shown now one of categories (box art)?
    const categoriesNow = x => tab === 'categories' || (verticalSlug() && x && x.kind === 'categories');

    // The list shown now, loaded once per key (tab, filters).
    function keyNow() {
      if (tab === 'categories') return `cat:${tagPill}`;
      if (tab === 'live') return `live:${sort}:${language}:${liveTag}`;
      if (verticalSlug()) return `v:${verticalSlug()}:${shelfOf.get(verticalSlug()) || 0}`;
      return `game:${opened ? opened.slug : ''}:${sort}:${language}:${catTag}`;
    }
    // The opened category's tab: its name and how many watch it ("Just Chatting · 1.2M
    // watching"), once one of its lists has loaded (any sort, language or tag: Twitch's count).
    function categoryTab() {
      let viewers = null;
      for (const [k, l] of lists) if (k.startsWith(`game:${opened.slug}:`) && l.extra && l.extra.category) { viewers = l.extra.category.viewers; break; }
      return viewers == null ? opened.name : tr('tw.browse.categoryTab', { name: opened.name, viewers: ns.vrKit.viewsText(short(viewers), true) });
    }
    function listNow() {
      if (verticalSlug()) return verticalList(verticalSlug());
      const k = keyNow();
      let x = lists.get(k);
      if (x) return x;
      // (kind and opts: what "load more" asks Twitch's page for: twitchBrowse.moreFromPage)
      const tagNow = tab === 'live' ? liveTag : tab === 'category' ? catTag : '';
      const opts = { sort, languages: language ? [language] : [], tags: tagNow ? [tagNow] : [], tagIds: tab === 'categories' && tagPill !== 'all' ? [tagPill] : [],
        slug: opened ? opened.slug : '' };
      x = { items: [], loading: true, error: '', extra: null, more: false, kind: tab === 'categories' ? 'categories' : tab === 'live' ? 'live' : 'category', opts };
      lists.set(k, x);
      const load = tab === 'categories' ? B().categories(opts.tagIds)
        : tab === 'live' ? B().streams(opts)
          : B().category(opened.slug, { sort, languages: opts.languages, tags: opts.tags }).then(r => (r ? { items: r.items, more: r.more, extra: r } : { items: [] }));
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
      onPage(() => B().moreFromPage(x.kind, x.opts)).then(r => {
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

    let lastItems = [], lastList = null;          // (what the last draw showed, for its clicks)
    function model(frame) {
      loadTags();
      const x = lastList = listNow(), cats = categoriesNow(x), perPage = host.style.perPageFor ? host.style.perPageFor(cats ? 'portrait' : null) : host.perPage;
      lastItems = x.items;
      const pageCount = Math.max(1, Math.ceil(x.items.length / perPage));
      page = Math.min(page, pageCount - 1);
      if (page >= pageCount - 1 && x.items.length) loadMore(x);      // (on the last page: the next batch)
      const tabs = [{ id: 'categories', label: tr('tw.browse.categories') }, { id: 'live', label: tr('tw.browse.live') },
        ...B().VERTICALS.map(s => ({ id: `v:${s}`, label: tr(`tw.browse.v.${s}`) })),
        ...(opened ? [{ id: 'category', label: categoryTab() }] : [])];
      // (a chip's menu is open while the shell keeps asking for it: that chip shows tonal)
      const choiceOpen = performance.now() - menuAsked.at < 150 && /^choice:/.test(menuAsked.control || '') ? menuAsked.control.slice(7) : null;
      let pills = [], pill = null, note = '', choices = [], field = null;
      if (tab === 'categories') {
        // (All, the tag picked from the All tags menu when it isn't among the first ones, then the first ones)
        const first = (tags || []).slice(0, MAX_TAG_PILLS), picked = tagPill !== 'all' && !first.some(t => t.id === tagPill) ? (tags || []).find(t => t.id === tagPill) : null;
        pills = [{ id: 'all', label: tr('tw.browse.all') }, ...(picked ? [picked] : []), ...first].map(t => (t.label ? t : { id: t.id, label: t.name }));
        pill = tagPill;
        if ((tags || []).length > MAX_TAG_PILLS) choices = [{ id: 'tags', label: tr('tw.browse.allTags') }];
      } else if (verticalSlug()) {                     // (a vertical: its shelves as pills, its subtitle as the note when it has no shelves yet)
        const d = x.vertical && x.vertical.data;
        pills = d ? d.shelves.map((s, i) => ({ id: String(i), label: s.title })) : [];
        pill = String(x.shelf);
        note = d && !pills.length ? d.subtitle : '';
      } else if (tagSearch) {                          // (searching tags: the field instead of the pills and chips)
        const t = tagSearch;
        field = { id: 'tags', text: t.text, placeholder: tr('tw.browse.tagPlaceholder'), focused: t.focused, button: tr('tw.browse.tagFilter'), clearable: true,
          suggestions: t.focused && t.suggestFor === t.text.trim() ? t.suggestions : [] };
      } else {
        choices = [{ id: 'sort', label: tr(`tw.browse.sort.${sort}`) }, { id: 'language', label: languageName(language) }, { id: 'tagsearch', label: tr('tw.browse.searchTags'), icon: 'search' }];
        const tag = tab === 'live' ? liveTag : catTag;
        pills = [{ id: 'all', label: tr('tw.browse.all') }, ...(tag ? [{ id: 'tag', label: tag }] : [])]; pill = tag ? 'tag' : 'all';
      }
      const items = x.items.slice(page * perPage, page * perPage + perPage).map(cats ? categoryCard : s => streamCard(s, tab !== 'category'));   // (in a category, not its name again)
      const m = {
        title: tr('tw.panel.browse'), tabs, tab, pills, pill, note, choices, choiceOpen, field,
        items, page, pageCount, more: x.more, loading: x.loading, now: frame.now / 1000,
        emptyText: x.loading ? tr('tw.loading') : x.error || tr('tw.browse.nothing'),
        shape: cats ? 'portrait' : null, body: null,
      };
      return { model: m, key: `${ver}|${keyNow()}|${page}|${choiceOpen}|${(tags || []).length}|${field ? JSON.stringify(field) : ''}|${x.loading && !items.length ? Math.floor(frame.now / 33) : ''}|${ns.i18n.version()}` };
    }

    // The Sort and Language menus (under their chips).
    function menu(control) {
      menuAsked = { control, at: performance.now() };
      if (control === 'choice:sort') return { items: SORTS.map(s => ({ id: s, text: tr(`tw.browse.sort.${s}`), on: s === sort })) };
      if (control === 'choice:language') return { items: LANGUAGES.map(l => ({ id: l || 'all', text: languageName(l), on: l === language })), width: 360 };
      if (control === 'choice:tags') {                  // (Categories: every category tag)
        return { items: [{ id: 'all', text: tr('tw.browse.all'), on: tagPill === 'all' }, ...(tags || []).map(t => ({ id: t.id, text: t.name, on: t.id === tagPill }))],
          scroll: true, width: 420 };
      }
      return null;
    }

    // ------------------------------------------------------------ searching stream tags
    // The field's keys come from the VR keyboard (host.typeInto); once typing pauses for
    // SUGGEST_AFTER_MS, Twitch's matching tags drop down under it (twitchBrowse.streamTags).
    // A suggestion, or Enter / Filter (the typed text), filters the list by that tag; × clears
    // the text, or with none closes the search; Escape stops typing.
    const SUGGEST_AFTER_MS = 200;
    function startTagSearch() {
      host.closeMenu();
      tagSearch = { text: '', focused: false, suggestions: [], suggestFor: '', asked: '', typedAt: 0 };
      typing(true);
    }
    function typing(on) {
      if (!tagSearch || tagSearch.focused === on) return;
      tagSearch.focused = on; host.typeInto(on); bump();
    }
    function endTagSearch() { typing(false); tagSearch = null; bump(); }
    function pickTag(tag) {
      tag = String(tag || '').trim();
      endTagSearch();
      if (!tag) return;
      if (tab === 'live') liveTag = tag; else catTag = tag;
      page = 0;
    }
    function tagKey(k) {
      const t = tagSearch;
      if (k === 'Enter') pickTag(t.suggestions.find(s => s.toLowerCase() === t.text.trim().toLowerCase()) || t.text);
      else if (k === 'Escape') typing(false);
      else if (k === 'Backspace') { t.text = Array.from(t.text).slice(0, -1).join(''); t.typedAt = performance.now(); }
      else if (k.length >= 1) { t.text += k; t.typedAt = performance.now(); }
      bump();
    }
    function tick() {
      const t = tagSearch, q = t && t.text.trim();
      if (!t || !t.focused || !q || q === t.asked || performance.now() - t.typedAt < SUGGEST_AFTER_MS) return;
      t.asked = q;
      B().streamTags(q).then(list => {
        if (tagSearch !== t || t.text.trim() !== q) return;
        t.suggestions = list.slice(0, 8); t.suggestFor = q; bump();
      }, err => ns.log.warn('[streamxr] Twitch tag suggestions unavailable:', err && err.message || err));
    }

    function event(ev) {
      const v = ev.value;
      if (ev.type === 'tab') { if (tagSearch) endTagSearch(); tab = v; page = 0; host.closeMenu(); }
      else if (ev.type === 'pill') {
        if (tab === 'categories') tagPill = v;
        else if (tab === 'live' && v === 'all') liveTag = '';
        else if (tab === 'category' && v === 'all') catTag = '';
        else if (verticalSlug()) shelfOf.set(verticalSlug(), +v);
        page = 0;
      } else if (ev.type === 'choice') {
        if (v === 'tagsearch') startTagSearch();
        else host.openMenu(`choice:${v}`, { below: true });           // (pressed again: it closes)
      } else if (ev.type === 'menu') {
        if (ev.menu === 'choice:sort') sort = v;
        else if (ev.menu === 'choice:language') language = v === 'all' ? '' : v;
        else if (ev.menu === 'choice:tags') tagPill = v;
        page = 0;
      } else if (tagSearch && ev.type === 'key') tagKey(ev.value);
      else if (tagSearch && ev.type === 'field') typing(true);
      else if (tagSearch && ev.type === 'clear') { if (tagSearch.text) { tagSearch.text = ''; tagSearch.suggestions = []; tagSearch.asked = ''; typing(true); } else endTagSearch(); }
      else if (tagSearch && ev.type === 'submit') pickTag(tagSearch.text);
      else if (tagSearch && ev.type === 'suggest') pickTag(tagSearch.suggestions[+v]);
      else if (ev.type === 'page') page = v === 'next' ? page + 1 : Math.max(0, page - 1);
      else if (ev.type === 'avatar') {                   // a stream card's channel picture: that channel in the Channel panel
        const it = lastItems[page * host.perPage + +v], c = host.panel('channel');
        if (it && it.channel && c && c.openChannel) c.openChannel(it.channel.login);
      } else if (ev.type === 'item') {
        const cats = categoriesNow(lastList), perPage = host.style.perPageFor ? host.style.perPageFor(cats ? 'portrait' : null) : host.perPage;
        const it = lastItems[page * perPage + +v];
        if (!it) return;
        if (cats) openCategory(it.slug, it.name);
        else if (it.channel) actions.navigate(`/${it.channel.login}`);
      }
      bump();
    }

    // Open on a category, or on Live Channels filtered by a stream tag (from the About panel).
    function openCategory(slug, name) {
      if (!slug) return;
      if (!opened || opened.slug !== slug) catTag = '';
      if (tagSearch) endTagSearch();
      opened = { slug, name: name || slug }; tab = 'category'; page = 0;
      host.open(); bump();
    }
    function openTag(tag) {
      if (!tag) return;
      if (tagSearch) endTagSearch();
      liveTag = tag; tab = 'live'; page = 0;
      host.open(); bump();
    }


    return { model, event, menu, tick, openCategory, openTag };
  }

  ns.twVr = ns.twVr || {};
  ns.twVr.browsePanel = { create };
})(globalThis.__streamxr = globalThis.__streamxr || {});
