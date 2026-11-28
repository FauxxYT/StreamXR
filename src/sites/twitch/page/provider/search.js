// Twitch's Search (the shell's 'top' zone): the search bar standing above the Safe Zone (click
// it to type: the in-VR keyboard comes up; the keys come through host.typeInto) and the
// results in the middle panel (Catalog style). While you type, Twitch's suggestions drop down
// under the bar (asked once typing pauses for SUGGEST_AFTER_MS, timed by the VR frame loop): a
// channel (a ● when it's live) opens it, a category opens it in the Browse panel, a phrase
// searches for it. Enter or Search searches; × clears it (the results go away) and stops
// typing; Escape, or a click on nothing, only stops typing. The results have three tabs:
// Channels (round pictures; LIVE on those streaming), Categories (box art) and Videos;
// picking one opens it in Twitch's page (a category: in Browse). A panel controller: see panels.js.
//   actions used: navigate(path).
(function (ns) {
  'use strict';

  const SUGGEST_AFTER_MS = 150;              // typing pause before suggestions are asked for
  const tr = (key, vars) => ns.i18n.t(key, vars);   // words in the interface language (strings-en.js)
  const B = () => ns.twitchBrowse, D = () => ns.twitchData;
  const short = n => ns.i18n.compactNumber(n);
  const clock = t => ns.vrPanelUI.formatTime(t);
  const LIVE_FLAG = () => ({ text: tr('tw.channel.live'), bg: '#E91916', fg: '#FFFFFF', dot: true });

  // Results as the shell's cards.
  const channelCard = c => ({ title: c.name, thumb: c.avatar, fit: 'round', flags: c.live ? [LIVE_FLAG()] : [],
    lines: [{ text: c.live ? [c.live.game && c.live.game.name, ns.vrKit.viewsText(short(c.live.viewers), true)].filter(Boolean).join('  ·  ') : tr('tw.followers', { n: short(c.followers) }) }] });
  const categoryCard = g => ({ title: g.name, thumb: g.boxArt, flags: [], lines: [{ text: ns.vrKit.viewsText(short(g.viewers), true) }] });
  const videoCard = v => ({ title: v.title, thumb: v.thumb, corner: clock(v.length), flags: [], lines: [{ text: [v.name, ns.vrKit.viewsText(short(v.views))].filter(Boolean).join('  ·  ') }] });

  function create(host) {
    const { actions } = host;
    let text = '', focused = false;            // the field: what's typed, and whether keys go to it
    let query = '', results = null, loading = false, error = '', tab = 'channels', page = 0, ver = 0;
    let suggestions = [], suggestFor = '';     // [{ text, kind, login, live, slug }] and the text they're for
    let typedAt = 0, asked = '';
    const bump = () => { ver++; };

    function textChanged() {
      typedAt = performance.now();
      if (!text.trim()) { asked = ''; if (suggestions.length) { suggestions = []; suggestFor = ''; bump(); } }
    }
    // Every frame: once typing has paused, ask for suggestions for the text (an answer for older
    // text is dropped).
    function tick(frame) {
      const t = text.trim();
      if (!focused || !t || t === asked || frame.now - typedAt < SUGGEST_AFTER_MS) return;
      asked = t;
      B().suggestions(t).then(list => {
        if (text.trim() !== t) return;
        suggestions = list.slice(0, 8); suggestFor = t; bump();
      }, err => ns.log.warn('[streamxr] Twitch search suggestions unavailable:', err && err.message || err));
    }

    function focus(on) {
      if (focused === on) return;
      focused = on; host.typeInto(on); bump();
    }
    // Search for what's in the field (nothing when it's empty), and stop typing.
    function submit() {
      const q = text.trim();
      focus(false);
      if (!q) return;
      query = q; error = ''; page = 0; loading = true; results = null; bump();
      B().search(q).then(r => { if (query === q) { results = r; tab = r.channels.length ? 'channels' : r.categories.length ? 'categories' : 'videos'; } },
        err => { if (query === q) error = tr('tw.search.failed'); ns.log.warn('[streamxr] Twitch search failed:', err && err.message || err); })
        .then(() => { if (query === q) { loading = false; bump(); } });
    }
    function key(k) {
      if (k === 'Enter') submit();
      else if (k === 'Escape') focus(false);
      else if (k === 'Backspace') { text = Array.from(text).slice(0, -1).join(''); bump(); textChanged(); }
      else if (Array.from(k).length === 1 || k.length > 1) { text += k; bump(); textChanged(); }
    }

    const listOf = t => (results ? results[t] || [] : []);
    const perPage = () => (host.style.perPageFor ? host.style.perPageFor(tab === 'categories' ? 'portrait' : null) : host.perPage);

    // A result or a suggestion picked.
    function openResult(t, it) {
      if (!it) return;
      if (t === 'channels') actions.navigate(`/${it.login}`);
      else if (t === 'videos') actions.navigate(`/videos/${it.id}`);
      else if (t === 'categories') { const b = host.panel('browse'); if (b && b.openCategory) b.openCategory(it.slug, it.name); }
    }

    function event(ev) {
      if (ev.type === 'field') focus(true);
      else if (ev.type === 'clear') { text = ''; query = ''; results = null; page = 0; loading = false; error = ''; textChanged(); focus(false); bump(); }
      else if (ev.type === 'submit') submit();
      else if (ev.type === 'suggest') {
        const s = suggestions[+ev.value];
        if (!s) return;
        if (s.kind === 'channel' && s.login) { focus(false); actions.navigate(`/${s.login}`); }
        else if (s.kind === 'category' && s.slug) { focus(false); openResult('categories', { slug: s.slug, name: s.text }); }
        else { text = s.text; submit(); }
      } else if (ev.type === 'key') { if (focused) key(ev.value); }
      else if (ev.type === 'tab') { tab = ev.value; page = 0; bump(); }
      else if (ev.type === 'page') {
        const count = Math.max(1, Math.ceil(listOf(tab).length / perPage()));
        page = ev.value === 'next' ? Math.min(count - 1, page + 1) : Math.max(0, page - 1); bump();
      } else if (ev.type === 'item') openResult(tab, listOf(tab)[page * perPage() + +ev.value]);
    }

    // Every frame while the panels are up: the results' Catalog model, `bar` (the search bar,
    // with the suggestions while typing: a channel's has ● when it's live) and `open` (the
    // results show once there's a search, until it's cleared).
    function model(frame) {
      const list = listOf(tab), per = perPage(), pageCount = Math.max(1, Math.ceil(list.length / per));
      page = Math.min(page, pageCount - 1);
      const card = tab === 'channels' ? channelCard : tab === 'categories' ? categoryCard : videoCard;
      const tabs = results ? ['channels', 'categories', 'videos'].map(id => ({ id, label: tr(`tw.search.${id}`, { n: listOf(id).length }) })) : [];
      const m = {
        title: tr('tw.panel.search'), tabs, tab, pills: [], pill: null, note: query ? tr('tw.search.resultsFor', { query }) : '',
        items: list.slice(page * per, page * per + per).map(card), page, pageCount, more: false, loading, now: frame.now / 1000,
        emptyText: loading ? tr('tw.search.searching') : error || (query ? tr('tw.search.noResults', { query }) : tr('tw.search.hint')),
        shape: tab === 'categories' ? 'portrait' : null, body: null,
      };
      const bar = { id: 'query', text, placeholder: tr('tw.search.placeholder'), focused, button: tr('tw.search.button'), clearable: !!text || !!query,
        suggestions: focused && suggestFor === text.trim() ? suggestions.map(s => (s.kind === 'channel' && s.live ? `${s.text}  ●` : s.text)) : [] };
      return { model: m, key: `${ver}|${tab}|${page}|${loading && !m.items.length ? Math.floor(frame.now / 33) : ''}|${ns.i18n.version()}`, bar, open: !!query };
    }

    return { model, event, tick };
  }

  ns.twVr = ns.twVr || {};
  ns.twVr.searchPanel = { create };
})(globalThis.__streamxr = globalThis.__streamxr || {});
