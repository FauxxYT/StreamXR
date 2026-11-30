// Browsing Twitch (docs/twitch.md, "Browse", "Tags", "Search", "Signed in"): the home
// page's featured streams, categories and their tags, live channels (all, or a category's,
// sorted and filtered), search and its suggestions, and the signed-in user's Following
// lists and notifications. Plain objects out; the provider turns them into cards.
// The first page of a list (up to 30) comes from StreamXR's own query; later pages need
// Twitch's integrity token, so they come from Twitch's own page (twitchData.pageAnswers).
(function (ns) {
  'use strict';

  const D = () => ns.twitchData;
  const MAX = 30;                                       // Twitch's limit on one page of a list

  // The fields of a live stream, and the plain object they become:
  //   { id, title, viewers, startedAt (ms), language, tags: [name], labels: [{ id, name }]
  //     (content warnings), preview (440x248), channel: { id, login, name, avatar, partner },
  //     game: { id, slug, name, boxArt } | null }
  const STREAM = `id title viewersCount createdAt type language previewImageURL(width: 440, height: 248)
    freeformTags { name } contentClassificationLabels { id localizedName }
    broadcaster { id login displayName profileImageURL(width: 70) roles { isPartner } }
    game { id slug displayName boxArtURL(width: 144, height: 192) }`;
  const streamOf = s => (!s ? null : {
    id: s.id, title: s.title || '', viewers: s.viewersCount || 0, startedAt: Date.parse(s.createdAt) || null, language: s.language || '',
    tags: (s.freeformTags || []).map(t => t.name), labels: (s.contentClassificationLabels || []).map(l => ({ id: l.id, name: l.localizedName })),
    preview: s.previewImageURL || '',
    channel: s.broadcaster ? { id: s.broadcaster.id, login: s.broadcaster.login, name: s.broadcaster.displayName, avatar: s.broadcaster.profileImageURL || '',
      partner: !!D().dig(s.broadcaster, 'roles', 'isPartner') } : null,
    game: s.game ? { id: s.game.id, slug: s.game.slug, name: s.game.displayName, boxArt: s.game.boxArtURL || '' } : null,
  });
  // A category: { id, slug, name, viewers, boxArt (285x380, 3:4), tags: [name] (Twitch's
  // category tags) }.
  const GAME = 'id slug displayName viewersCount boxArtURL(width: 285, height: 380) tags(tagType: CONTENT) { id localizedName }';
  const gameOf = g => (!g ? null : { id: g.id, slug: g.slug, name: g.displayName, viewers: g.viewersCount || 0, boxArt: g.boxArtURL || '', tags: (g.tags || []).map(t => t.localizedName) });

  // Stream sorts (Twitch's "Sort by"): Recommended For You, Viewers (High to Low), Viewers
  // (Low to High), Recently Started.
  const SORTS = ['RELEVANCE', 'VIEWER_COUNT', 'VIEWER_COUNT_ASC', 'RECENT'];
  // The options object of a stream list: { sort, tags: [free-form tag names], languages: ['EN' …] }.
  const optionsOf = (o = {}) => ({ sort: SORTS.includes(o.sort) ? o.sort : 'RELEVANCE', freeformTags: o.tags && o.tags.length ? o.tags : null,
    broadcasterLanguages: (o.languages || []).map(l => String(l).toUpperCase()) });

  // ---------------------------------------------------------------- home
  // The home page's featured streams (its carousel): [{ stream, sponsored }].
  async function featured(language = 'en') {
    const d = await D().gql(`query($lang: String) { featuredStreams(first: 8, language: $lang) { isSponsored stream { ${STREAM} } } }`, { lang: language });
    return (d.featuredStreams || []).map(f => ({ stream: streamOf(f.stream), sponsored: !!f.isSponsored })).filter(f => f.stream);
  }

  // ---------------------------------------------------------------- live channels
  // Live streams across Twitch, the first page: { items: [stream], more }.
  async function streams(opts) {
    const d = await D().gql(`query($o: StreamOptions) { streams(first: ${MAX}, options: $o) { edges { node { ${STREAM} } } pageInfo { hasNextPage } } }`, { o: optionsOf(opts) });
    return { items: (D().dig(d, 'streams', 'edges') || []).map(e => streamOf(e.node)), more: !!D().dig(d, 'streams', 'pageInfo', 'hasNextPage') };
  }

  // ---------------------------------------------------------------- categories
  // Categories by viewers (optionally only those with Twitch category tag ids `tagIds`), the
  // first page: { items: [category], more }.
  async function categories(tagIds = []) {
    const d = await D().gql(`query($t: [String!]) { games(first: ${MAX}, options: { sort: VIEWER_COUNT, tags: $t }) { edges { node { ${GAME} } } pageInfo { hasNextPage } } }`, { t: tagIds });
    return { items: (D().dig(d, 'games', 'edges') || []).map(e => gameOf(e.node)), more: !!D().dig(d, 'games', 'pageInfo', 'hasNextPage') };
  }
  // A category's page: its header (category + followers, description) and its live streams'
  // first page: { category, followers, description, items: [stream], more }.
  async function category(slug, opts) {
    const d = await D().gql(`query($s: String!, $o: GameStreamOptions) { game(slug: $s) { ${GAME} followersCount description
      streams(first: ${MAX}, options: $o) { edges { node { ${STREAM} } } pageInfo { hasNextPage } } } }`, { s: slug, o: optionsOf(opts) });
    const g = d.game;
    if (!g) return null;
    return { category: gameOf(g), followers: g.followersCount || 0, description: g.description || '',
      items: (D().dig(g, 'streams', 'edges') || []).map(e => streamOf(e.node)), more: !!D().dig(g, 'streams', 'pageInfo', 'hasNextPage') };
  }

  // ---------------------------------------------------------------- tags
  // Twitch's category tags matching `text` ('' : all of them, about 40): [{ id, name }].
  async function categoryTags(text = '') {
    const d = await D().gql('query($q: String!) { searchCategoryTags(userQuery: $q, limit: 100) { id localizedName } }', { q: text });
    return (d.searchCategoryTags || []).map(t => ({ id: t.id, name: t.localizedName }));
  }
  // Streamers' free-form tags matching `text` (a category page's tag search): [name].
  async function streamTags(text) {
    if (!text) return [];
    const d = await D().gql('query($q: String!) { searchFreeformTags(userQuery: $q, first: 100) { edges { node { tagName } } } }', { q: text });
    return (D().dig(d, 'searchFreeformTags', 'edges') || []).map(e => e.node.tagName);
  }

  // ---------------------------------------------------------------- search
  // Suggestions while typing: [{ text, kind: 'channel' | 'category' | 'term', login, live, slug }].
  async function suggestions(text) {
    if (!text) return [];
    const d = await D().gql(`query($q: String!) { searchSuggestions(queryFragment: $q, withOfflineChannelContent: false) { edges { node { text content {
      __typename ... on SearchSuggestionChannel { login isLive } ... on SearchSuggestionCategory { game { slug } } } } } } }`, { q: text });
    return (D().dig(d, 'searchSuggestions', 'edges') || []).map(e => {
      const n = e.node, c = n.content || {};
      return c.__typename === 'SearchSuggestionChannel' ? { text: n.text, kind: 'channel', login: c.login, live: !!c.isLive }
        : c.__typename === 'SearchSuggestionCategory' ? { text: n.text, kind: 'category', slug: D().dig(c, 'game', 'slug') }
          : { text: n.text, kind: 'term' };
    });
  }
  // Search results: { channels: [{ login, name, avatar, followers, live: stream | null }],
  // channelsTotal, categories: [category], videos: [{ id, title, length, views, thumb, login, name }] }.
  async function search(term) {
    const d = await D().gql(`query($q: String!) { searchFor(userQuery: $q, platform: "web") {
      channels { totalMatches edges { item { ... on User { login displayName profileImageURL(width: 70) followers { totalCount } stream { ${STREAM} } } } } }
      games { edges { item { ... on Game { ${GAME} } } } }
      videos { edges { item { ... on Video { id title lengthSeconds viewCount previewThumbnailURL(width: 320, height: 180) owner { login displayName } } } } } } }`, { q: term });
    const s = d.searchFor || {};
    return {
      channels: (D().dig(s, 'channels', 'edges') || []).map(e => e.item).filter(Boolean).map(u => ({ login: u.login, name: u.displayName, avatar: u.profileImageURL || '',
        followers: D().dig(u, 'followers', 'totalCount') || 0, live: streamOf(u.stream) })),
      channelsTotal: D().dig(s, 'channels', 'totalMatches') || 0,
      categories: (D().dig(s, 'games', 'edges') || []).map(e => gameOf(e.item)).filter(Boolean),
      videos: (D().dig(s, 'videos', 'edges') || []).map(e => e.item).filter(Boolean).map(v => ({ id: v.id, title: v.title, length: v.lengthSeconds || 0,
        views: v.viewCount || 0, thumb: v.previewThumbnailURL || '', login: D().dig(v, 'owner', 'login') || '', name: D().dig(v, 'owner', 'displayName') || '' })),
    };
  }

  // ---------------------------------------------------------------- signed in
  // Followed channels live now (the page's saved query; signed out: []): each entry a user with
  // its stream (checked 2026-11-10); the preview at the size of the other cards.
  async function followedLive() {
    if (!D().signedIn()) return [];
    const d = await D().saved('FollowingLive_CurrentUser', { limit: MAX, imageWidth: 50, includeCostreaming: true });
    return (D().dig(d, 'currentUser', 'followedLiveUsers', 'edges') || []).map(e => streamOf(e.node && e.node.stream ? { ...e.node.stream, broadcaster: e.node } : null))
      .filter(Boolean).map(s => ({ ...s, preview: s.channel ? D().previewOf(s.channel.login) : s.preview }));
  }
  // The newest videos of followed channels (saved query; signed out: []): [{ id, title, length,
  // views, publishedAt, thumb, game, channel: { login, name, avatar } }].
  async function followedVideos() {
    if (!D().signedIn()) return [];
    const d = await D().saved('FollowedVideos_CurrentUser', { includePreviewBlur: false, limit: MAX });
    return (D().dig(d, 'currentUser', 'followedVideos', 'edges') || []).map(e => e && e.node).filter(Boolean).map(v => ({
      id: v.id, title: v.title || '', length: v.lengthSeconds || 0, views: v.viewCount || 0, publishedAt: Date.parse(v.publishedAt) || null, thumb: v.previewThumbnailURL || '',
      game: D().dig(v, 'game', 'displayName') || '', channel: v.owner ? { login: v.owner.login, name: v.owner.displayName, avatar: v.owner.profileImageURL || '' } : null }));
  }
  // The channels you follow, the most recent first (saved query; signed out: []): { items:
  // [{ login, name, avatar, followedAt }], total }.
  async function followedChannels() {
    if (!D().signedIn()) return { items: [], total: 0 };
    const d = await D().saved('ChannelFollows', { limit: MAX, order: 'DESC' });
    const f = D().dig(d, 'user', 'follows') || {};
    // (the page's query has no total count: the list's length then)
    return { total: f.totalCount || (f.edges || []).length, items: (f.edges || []).map(e => e && e.node).filter(Boolean).map(u => ({ login: u.login, name: u.displayName, avatar: u.profileImageURL || '',
      followedAt: Date.parse(D().dig(u, 'self', 'follower', 'followedAt')) || null })) };
  }
  // Followed categories that are live (StreamXR's own query works for these).
  async function followedCategories() {
    if (!D().signedIn()) return [];
    const d = await D().gql(`query { currentUser { followedGames(first: ${MAX}, type: LIVE) { nodes { ${GAME} } } } }`);
    return (D().dig(d, 'currentUser', 'followedGames', 'nodes') || []).map(gameOf);
  }
  // The bell's notifications: [{ id, type, text, at (ms), read, image, url (where it leads) }].
  async function notifications() {
    if (!D().signedIn()) return [];
    const d = await D().gql('query { currentUser { notifications(first: 20) { edges { node { id type body createdAt isRead thumbnailURL actions { url } } } } } }');
    return (D().dig(d, 'currentUser', 'notifications', 'edges') || []).map(e => ({ id: e.node.id, type: e.node.type, text: e.node.body || '', at: Date.parse(e.node.createdAt) || 0,
      read: !!e.node.isRead, image: e.node.thumbnailURL || '', url: D().dig(e.node, 'actions', 0, 'url') || '' }));
  }

  // ---------------------------------------------------------------- more, through Twitch's page
  // The next page of a list (docs/twitch.md, "load more"): pages after the first need Twitch's
  // integrity token, which StreamXR never makes or copies, so Twitch's own page loads them:
  // the page moves to the matching list (the stream keeps playing in Twitch's mini player),
  // its list's own loadMore (its React component's, found by walking the page's React tree:
  // the same call its scrolling makes) runs, and its answer (twitchData.pageAnswers) is read.
  // kind: 'live' ({ sort, tags: [one tag at most] }), 'category' ({ slug, sort }),
  // 'categories' (Twitch's own order), 'videos' ({ login, type }) or 'clips' ({ login,
  // period }): a channel's. Lists the page can't show with these filters (a
  // language, a category tag, a tag in a category) answer null at once (they stay at their first 30), as does a
  // page that doesn't answer in time. -> Promise of { items, more } | null.
  const PAGE_LISTS = {
    live: { op: 'BrowsePage_Popular', conn: d => d.streams, map: streamOf,
      path: o => `/directory/all${o.tags && o.tags.length ? `/tags/${encodeURIComponent(o.tags[0])}` : ''}?sort=${o.sort || 'RELEVANCE'}`,
      fits: (o, v) => (v.options || {}).sort === (o.sort || 'RELEVANCE') },
    category: { op: 'DirectoryPage_Game', conn: d => d.game && d.game.streams, map: streamOf,
      path: o => `/directory/category/${o.slug}?sort=${o.sort || 'RELEVANCE'}`,
      fits: (o, v) => v.slug === o.slug && (v.options || {}).sort === (o.sort || 'RELEVANCE') },
    categories: { op: 'BrowsePage_AllDirectories', conn: d => d.directoriesWithTags, path: () => '/directory', fits: () => true,
      map: n => (n ? { id: n.id, slug: n.slug, name: n.displayName || n.name, viewers: n.viewersCount || 0, boxArt: n.avatarURL || '', tags: (n.tags || []).map(t => t.localizedName) } : null) },
    // A channel's videos ({ login, type: 'ARCHIVE' | 'HIGHLIGHT' | 'UPLOAD' }, newest first)
    // and clips ({ login, period: 'LAST_DAY' … 'ALL_TIME' }, most viewed): their pages'
    // lists are other components (found by their own props).
    videos: { op: 'FilterableVideoTower_Videos', conn: d => d.user && d.user.videos,
      map: (n, o) => (n ? ns.twitchChannel.videoOf({ ...n, broadcastType: n.broadcastType || o.type, restriction: n.restriction || n.resourceRestriction }) : null),
      path: o => `/${o.login}/videos?filter=${VIDEO_FILTERS[o.type] || 'all'}&sort=time`,
      fits: (o, v) => v.channelOwnerLogin === o.login && (v.broadcastType || null) === (o.type || null) && v.videoSort === 'TIME',
      list: p => 'channelLogin' in p && 'filter' in p },
    clips: { op: 'ClipsCards__User', conn: d => d.user && d.user.clips, map: n => (n ? ns.twitchChannel.clipOf(n) : null),
      path: o => `/${o.login}/clips?filter=clips&range=${CLIP_RANGES[o.period] || '7d'}`,
      fits: (o, v) => v.login === o.login && (v.criteria || {}).filter === o.period,
      list: p => 'popularClips' in p },
  };
  const VIDEO_FILTERS = { ARCHIVE: 'archives', HIGHLIGHT: 'highlights', UPLOAD: 'uploads' };
  const CLIP_RANGES = { LAST_DAY: '24hr', LAST_WEEK: '7d', LAST_MONTH: '30d', ALL_TIME: 'all' };
  // The page's list component's loadMore (the Browse lists' props { loadMore, contentLength, … },
  // or what `list` picks), or null.
  function pageLoadMore(list = p => 'contentLength' in p) {
    const main = document.querySelector('main');
    const key = main && Object.keys(main).find(k => k.startsWith('__reactFiber'));
    if (!key) return null;
    let f = main[key];
    while (f.return) f = f.return;
    const stack = [f];
    for (let n = 0; stack.length && n < 80000; n++) {
      const x = stack.pop(), p = x.memoizedProps;
      if (p && typeof p === 'object' && typeof p.loadMore === 'function' && list(p)) return p.loadMore;
      if (x.sibling) stack.push(x.sibling);
      if (x.child) stack.push(x.child);
    }
    return null;
  }
  // (one at a time, whichever panel asks: the page can only show one list)
  let moreQueue = Promise.resolve();
  function moreFromPage(kind, opts = {}) {
    const run = () => morePage(kind, opts), p = moreQueue.then(run, run);
    moreQueue = p.catch(() => null);
    return p;
  }
  async function morePage(kind, opts) {
    const L = PAGE_LISTS[kind], page = ns.twitchPage;
    if (!L || !page || (opts.languages || []).length || (kind === 'categories' && (opts.tagIds || []).length) || (opts.tags || []).length > (kind === 'live' ? 1 : 0)) return null;
    // (the page moves when its address differs; it's ready once its path matches, as Twitch may
    // tidy the query away: the answer's own variables are checked anyway)
    const path = L.path(opts), here = () => location.pathname + location.search, want = path.split('?')[0];
    if (here() !== path) {
      page.navigate(path);
      await D().sleep(1200);                                // (the new page's list replaces the old one)
    }
    if (!(await page.until(() => location.pathname === want && pageLoadMore(L.list), 8000))) return null;
    // The next answer for this list, after asking the page's list for more.
    const answer = new Promise(resolve => {
      const stop = D().onPageAnswer((name, vars, data) => { if (name === L.op && vars.cursor && L.fits(opts, vars)) { stop(); resolve(data); } });
      D().sleep(8000).then(() => { stop(); resolve(null); });
    });
    try { await pageLoadMore(L.list)(); } catch (_) { return null; }
    const data = await answer, c = data && L.conn(data);
    if (!c) return null;
    return { items: (c.edges || []).map(e => L.map(e.node, opts)).filter(Boolean), more: !!D().dig(c, 'pageInfo', 'hasNextPage') };
  }

  // ---------------------------------------------------------------- the vertical pages
  // Games, IRL, Music & DJs, Creative, Esports (`/directory/<slug>`): only Twitch's own page
  // gets them (StreamXR's own query and the page's saved one answer "service error" without its
  // token: docs/twitch.md). Moving the page by its address doesn't open one (Twitch's app needs
  // its own link), so the page goes to /directory and its own link for that vertical is
  // clicked; the vertical's data is then read from the page's React tree (a component's
  // props.data.verticalDirectory), which works for a visit served from Twitch's cache too.
  // -> Promise of { title, subtitle, shelves: [{ title, kind: 'categories' | 'streams', items }] }
  // (categories as gameOf, streams as streamOf), or null when the page didn't show it in time.
  const VERTICALS = ['gaming', 'irl', 'music', 'creative', 'esports'];
  const shelfText = t => (t ? t.fallbackLocalizedTitle || (t.localizedTitleTokens || []).map(x => x.node && x.node.text).filter(Boolean).join('') : '') || '';
  function pageVertical() {
    const main = document.querySelector('main');
    const key = main && Object.keys(main).find(k => k.startsWith('__reactFiber'));
    if (!key) return null;
    let f = main[key];
    while (f.return) f = f.return;
    const stack = [f];
    for (let n = 0; stack.length && n < 60000; n++) {
      const x = stack.pop(), p = x.memoizedProps;
      const v = p && p.data && p.data.verticalDirectory;
      if (v && v.shelfGroups) return v;
      if (x.sibling) stack.push(x.sibling);
      if (x.child) stack.push(x.child);
    }
    return null;
  }
  async function vertical(slug) {
    const page = ns.twitchPage;
    if (!page || !VERTICALS.includes(slug)) return null;
    const path = `/directory/${slug}`, link = () => document.querySelector(`a[href="${path}"]`);
    const before = location.pathname === path ? null : pageVertical();
    if (location.pathname !== path) {
      if (!link()) { page.navigate('/directory'); if (!(await page.until(link, 8000))) return null; }
      link().click();                                     // (Twitch's own link: its app opens the vertical)
    }
    let vd = null;
    if (!(await page.until(() => location.pathname === path && (vd = pageVertical()) && vd !== before, 10000))) return null;
    const shelves = [];
    for (const group of vd.shelfGroups || []) {
      for (const s of group.shelves || []) {
        const nodes = (D().dig(s, 'content', 'edges') || []).map(e => e && e.node).filter(Boolean);
        if (!nodes.length) continue;
        const games = nodes[0].__typename === 'Game';
        const items = games
          ? nodes.map(g => ({ id: g.id, slug: g.slug, name: g.displayName || g.name, viewers: g.viewersCount || 0, boxArt: D().sized(g.boxArtURL, 285, 380), tags: (g.gameTags || []).map(t => t.localizedName) }))
          : nodes.map(streamOf).filter(Boolean);
        shelves.push({ title: shelfText(s.title), kind: games ? 'categories' : 'streams', items });
      }
    }
    return { title: shelfText(vd.title), subtitle: shelfText(vd.subtitle), shelves };
  }

  // ---------------------------------------------------------------- viewers also watch
  // "<channel> Viewers Also Watch": the "Similar Channels" section of the page's side menu
  // (SideNav), which Twitch's page fetches with each channel page (for that channel: its
  // recommendationContext.channelName); read from what the page fetched, no request of
  // StreamXR's own. -> [stream] (streamOf's shape; the preview from the channel's login; no
  // tags), [] when the page hasn't fetched it for that channel.
  // (A page loaded fresh fetched its side menu before StreamXR watched its requests: then the
  // menu's data is read from the page's React tree, a component's props.data.sideNav, checked to
  // be this channel's by the section title naming it.)
  function sideNavInTree() {
    const root = document.querySelector('#side-nav') || document.querySelector('.side-nav') || document.body;
    const key = root && Object.keys(root).find(k => k.startsWith('__reactFiber'));
    if (!key) return null;
    let f = root[key];
    while (f.return) f = f.return;
    const stack = [f];
    for (let n = 0; stack.length && n < 120000; n++) {
      const x = stack.pop(), p = x.memoizedProps, sn = p && p.data && p.data.sideNav;
      if (sn && sn.sections) return sn;
      if (x.sibling) stack.push(x.sibling);
      if (x.child) stack.push(x.child);
    }
    return null;
  }
  const sectionsOf = sn => { const s = sn && sn.sections; return s ? (s.edges ? s.edges.map(e => e.node) : s) : []; };
  function similar(login) {
    login = String(login || '').toLowerCase();
    const answers = D().pageAnswers('SideNav').filter(a => String(D().dig(a.variables, 'input', 'recommendationContext', 'channelName') || '').toLowerCase() === login);
    const last = answers[answers.length - 1];
    const isSimilar = s => s && D().dig(s, 'title', 'key') === 'SimilarSectionTitle';
    let sec = last ? sectionsOf(last.data.sideNav).find(isSimilar) : null;
    if (!sec) {
      const tree = sectionsOf(sideNavInTree()).find(isSimilar);
      const names = tree ? (D().dig(tree, 'title', 'localizedTitleTokens') || []).map(t => String(D().dig(t, 'node', 'login') || '').toLowerCase()) : [];
      if (names.includes(login)) sec = tree;
    }
    return ((sec && D().dig(sec, 'content', 'edges')) || []).map(e => e && e.node).filter(n => n && n.broadcaster).map(n => ({
      id: n.id, title: D().dig(n, 'broadcaster', 'broadcastSettings', 'title') || '', viewers: n.viewersCount || 0, startedAt: null, language: '', tags: [], labels: [],
      preview: D().previewOf(n.broadcaster.login, 440, 248),
      channel: { id: n.broadcaster.id, login: n.broadcaster.login, name: n.broadcaster.displayName, avatar: n.broadcaster.profileImageURL || '', partner: false },
      game: n.game ? { id: n.game.id, slug: n.game.slug, name: n.game.displayName || n.game.name, boxArt: '' } : null,
    }));
  }

  ns.twitchBrowse = { SORTS, streamOf, gameOf, featured, streams, categories, category, categoryTags, streamTags, suggestions, search, followedLive, followedVideos, followedChannels, followedCategories, notifications,
    moreFromPage, VERTICALS, vertical, similar };
})(globalThis.__streamxr = globalThis.__streamxr || {});
