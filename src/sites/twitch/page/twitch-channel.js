// A Twitch channel (docs/twitch.md, "A channel page", "A live stream", "A VOD"): its
// details and what it's streaming, its videos, clips and schedule, its panels, goals and
// Stream Together partners, its top supporters, a VOD's details and chapters, and the signed-in viewer's
// channel points, watch streak and drops there. Plain objects out.
(function (ns) {
  'use strict';

  const D = () => ns.twitchData;
  const B = () => ns.twitchBrowse;

  // A channel: { id, login, name, avatar (300), banner, offlineImage, description, followers,
  // partner, affiliate, live: stream | null (twitchBrowse.streamOf, plus restriction: e.g.
  // 'SUB_ONLY_LIVE' | null), lastBroadcast: { title,
  // startedAt, game } | null, socials: [{ name, title, url }], team: name | null,
  // panels: [{ title, text, link, image }] }. null when there's no such channel.
  async function channel(login) {
    const d = await D().gql(`query($l: String!) { user(login: $l) {
      id login displayName description profileImageURL(width: 300) bannerImageURL offlineImageURL
      followers { totalCount } roles { isPartner isAffiliate } primaryTeam { displayName }
      stream { id title viewersCount createdAt type language previewImageURL(width: 440, height: 248) freeformTags { name } restriction { type }
        contentClassificationLabels { id localizedName } game { id slug displayName boxArtURL(width: 144, height: 192) } }
      lastBroadcast { title startedAt game { displayName } }
      channel { socialMedias { name title url } }
      panels { id type ... on DefaultPanel { title description linkURL imageURL } } } }`, { l: login });
    const u = d.user;
    if (!u) return null;
    const live = u.stream ? B().streamOf({ ...u.stream, broadcaster: { id: u.id, login: u.login, displayName: u.displayName, profileImageURL: u.profileImageURL, roles: u.roles } }) : null;
    if (live) live.restriction = D().dig(u.stream, 'restriction', 'type') || null;   // (e.g. 'SUB_ONLY_LIVE')
    return {
      id: u.id, login: u.login, name: u.displayName, avatar: u.profileImageURL || '', banner: u.bannerImageURL || '', offlineImage: u.offlineImageURL || '',
      description: u.description || '', followers: D().dig(u, 'followers', 'totalCount') || 0,
      partner: !!D().dig(u, 'roles', 'isPartner'), affiliate: !!D().dig(u, 'roles', 'isAffiliate'), live,
      lastBroadcast: u.lastBroadcast ? { title: u.lastBroadcast.title || '', startedAt: Date.parse(u.lastBroadcast.startedAt) || null, game: D().dig(u, 'lastBroadcast', 'game', 'displayName') || '' } : null,
      socials: D().dig(u, 'channel', 'socialMedias') || [], team: D().dig(u, 'primaryTeam', 'displayName') || null,
      panels: (u.panels || []).filter(p => p.type === 'DEFAULT').map(p => ({ title: p.title || '', text: p.description || '', link: p.linkURL || '', image: p.imageURL || '' })),
    };
  }

  // A video: { id, title, length (s), views, publishedAt (ms), type ('ARCHIVE' | 'HIGHLIGHT'
  // | 'UPLOAD' | 'PAST_PREMIERE'), thumb (320x180), game, restricted (this viewer can't watch
  // it), restriction (its kind, e.g. 'SUB_ONLY_LIVE', or null) }.
  const VIDEO = 'id title lengthSeconds viewCount publishedAt broadcastType previewThumbnailURL(width: 320, height: 180) game { displayName } restriction { type } self { isRestricted }';
  const videoOf = v => ({ id: v.id, title: v.title || '', length: v.lengthSeconds || 0, views: v.viewCount || 0, publishedAt: Date.parse(v.publishedAt) || null,
    type: v.broadcastType, thumb: v.previewThumbnailURL || '', game: D().dig(v, 'game', 'displayName') || '', restricted: !!D().dig(v, 'self', 'isRestricted'),
    restriction: D().dig(v, 'restriction', 'type') || null });
  // A channel's videos, the first page (up to 30): type 'ARCHIVE' (past broadcasts) |
  // 'HIGHLIGHT' | 'UPLOAD' | 'PAST_PREMIERE' | null (all); sort 'TIME' | 'VIEWS'.
  async function videos(login, type = null, sort = 'TIME') {
    const d = await D().gql(`query($l: String!, $t: BroadcastType, $s: VideoSort) { user(login: $l) { videos(first: 30, type: $t, sort: $s) { edges { node { ${VIDEO} } } pageInfo { hasNextPage } } } }`,
      { l: login, t: type, s: sort });
    const c = D().dig(d, 'user', 'videos');
    return { items: (D().dig(c, 'edges') || []).map(e => videoOf(e.node)), more: !!D().dig(c, 'pageInfo', 'hasNextPage') };
  }

  // A channel's clips, most viewed, the first page: period 'LAST_DAY' | 'LAST_WEEK' |
  // 'LAST_MONTH' | 'ALL_TIME'. A clip: { id, slug, title, views, length, createdAt, thumb,
  // clipper, game, vod: { id, offset } | null } (clips play in VR as their VOD from that point).
  async function clips(login, period = 'LAST_WEEK') {
    const d = await D().gql(`query($l: String!, $p: ClipsPeriod) { user(login: $l) { clips(first: 30, criteria: { period: $p, sort: VIEWS_DESC }) { edges { node {
      id slug title viewCount durationSeconds createdAt thumbnailURL curator { displayName } game { displayName } videoOffsetSeconds video { id } } } pageInfo { hasNextPage } } } }`,
    { l: login, p: period });
    const c = D().dig(d, 'user', 'clips');
    return { items: (D().dig(c, 'edges') || []).map(e => clipOf(e.node)), more: !!D().dig(c, 'pageInfo', 'hasNextPage') };
  }
  // A clip's node (StreamXR's query's or Twitch's page's: the page's has no video) as a clip.
  const clipOf = n => ({ id: n.id, slug: n.slug, title: n.title || '', views: n.viewCount || 0, length: n.durationSeconds || 0,
    createdAt: Date.parse(n.createdAt) || null, thumb: n.thumbnailURL || '', clipper: D().dig(n, 'curator', 'displayName') || '',
    game: D().dig(n, 'game', 'displayName') || D().dig(n, 'game', 'name') || '', vod: n.video ? { id: n.video.id, offset: n.videoOffsetSeconds || 0 } : null });

  // The extensions a channel has turned on: [{ name, where: 'PANEL' | 'VIDEO_OVERLAY' |
  // 'COMPONENT' }] (Twitch's page draws them; VR can't).
  async function extensions(login) {
    const d = await D().gql('query($l: String!) { user(login: $l) { channel { selfInstalledExtensions { installation { extension { name } activationConfig { anchor state } } } } } }', { l: login });
    return (D().dig(d, 'user', 'channel', 'selfInstalledExtensions') || []).map(x => x && x.installation).filter(i => i && D().dig(i, 'activationConfig', 'state') === 'ACTIVE')
      .map(i => ({ name: D().dig(i, 'extension', 'name') || '', where: D().dig(i, 'activationConfig', 'anchor') || '' })).filter(x => x.name);
  }

  // A channel's schedule: [{ start (ms), end (ms), title, categories: [name] }] ([] for none).
  async function schedule(login) {
    const d = await D().gql('query($l: String!) { user(login: $l) { channel { schedule { segments { startAt endAt title categories { displayName } } } } } }', { l: login });
    return (D().dig(d, 'user', 'channel', 'schedule', 'segments') || []).map(s => ({ start: Date.parse(s.startAt) || null, end: Date.parse(s.endAt) || null, title: s.title || '',
      categories: (s.categories || []).map(c => c.displayName) }));
  }

  // A VOD: { id, title, length, views, publishedAt, channel: { login, name, avatar }, game,
  // storyboard (the seek previews' JSON URL), chapters: [{ title, start (s), length (s) }],
  // restricted }.
  async function vod(id) {
    const d = await D().gql(`query($v: ID!) { video(id: $v) { ${VIDEO} seekPreviewsURL owner { login displayName profileImageURL(width: 70) }
      moments(first: 50, momentRequestType: VIDEO_CHAPTER_MARKERS) { edges { node { description positionMilliseconds durationMilliseconds } } } } }`, { v: String(id) });
    const v = d.video;
    if (!v) return null;
    return { ...videoOf(v), storyboard: v.seekPreviewsURL || '',
      channel: v.owner ? { login: v.owner.login, name: v.owner.displayName, avatar: v.owner.profileImageURL || '' } : null,
      chapters: (D().dig(v, 'moments', 'edges') || []).map(e => ({ title: e.node.description || '', start: (e.node.positionMilliseconds || 0) / 1000, length: (e.node.durationMilliseconds || 0) / 1000 })) };
  }

  // A VOD's seek previews (its storyboard: the JSON at vod().storyboard), the sharpest set:
  // { count, cols, rows, width, height (one tile, px), interval (seconds per tile), images:
  // [full URLs] }, or null (none: e.g. a stream still being processed answers 403).
  async function storyboard(url) {
    if (!url) return null;
    const res = await fetch(url);
    if (!res.ok) return null;
    const sets = await res.json();
    const best = (Array.isArray(sets) ? sets : []).filter(s => s && s.cols && s.rows && s.width && (s.images || []).length)
      .sort((a, b) => b.width - a.width)[0];
    if (!best) return null;
    const base = url.slice(0, url.lastIndexOf('/') + 1);
    return { count: best.count || 0, cols: best.cols, rows: best.rows, width: best.width, height: best.height, interval: best.interval || 0,
      images: best.images.map(name => base + name) };
  }

  // A clip: { id, slug, title, length, thumb, game, channel: { login, name }, vod: { id, offset }
  // | null (clips play in VR as their VOD from that point: their own video can't be drawn) },
  // or null.
  async function clip(slug) {
    const d = await D().gql(`query($s: ID!) { clip(slug: $s) { id slug title thumbnailURL durationSeconds videoOffsetSeconds video { id }
      broadcaster { login displayName } game { displayName } } }`, { s: slug });
    const c = d.clip;
    if (!c) return null;
    return { id: c.id, slug: c.slug, title: c.title || '', length: c.durationSeconds || 0, thumb: c.thumbnailURL || '', game: D().dig(c, 'game', 'displayName') || '',
      channel: c.broadcaster ? { login: c.broadcaster.login, name: c.broadcaster.displayName } : null,
      vod: c.video ? { id: c.video.id, offset: c.videoOffsetSeconds || 0 } : null };
  }

  // Active goals: [{ id, description, current, target }].
  async function goals(login) {
    const d = await D().gql('query($l: String!) { channel(name: $l) { goals(states: [ACTIVE]) { edges { node { id description currentContributions targetContributions } } } } }', { l: login });
    return (D().dig(d, 'channel', 'goals', 'edges') || []).map(e => ({ id: e.node.id, description: e.node.description || '', current: e.node.currentContributions || 0, target: e.node.targetContributions || 0 }));
  }

  // The live poll, or null: { id, title, status, choices: [{ title, votes }] }.
  async function poll(login) {
    const d = await D().gql('query($l: String!) { user(login: $l) { viewablePoll { id title status choices { title votes { total } } } } }', { l: login });
    const p = D().dig(d, 'user', 'viewablePoll');
    return p ? { id: p.id, title: p.title || '', status: p.status, choices: (p.choices || []).map(c => ({ title: c.title, votes: D().dig(c, 'votes', 'total') || 0 })) } : null;
  }

  // What's happening on a live channel, for the cards above its chat (one request; times in ms):
  //   { poll: { id, title, status (ACTIVE …), endsAt, voters, choices: [{ title, votes }] } | null,
  //     prediction: { id, title, status (ACTIVE: open until endsAt; LOCKED: waiting for the
  //       result; RESOLVED: winner set, endedAt), endsAt, endedAt, winner (an outcome id),
  //       outcomes: [{ id, title, color ('BLUE' | 'PINK'), points, users }] } | null (the open or
  //       locked one, else the last resolved),
  //     hypeTrain: { level, progress, goal (this level's points so far and needed), endsAt } | null,
  //     goals: [{ id, description, kind (FOLLOWERS, SUBSCRIPTIONS …), current, target }] }
  async function happenings(login) {
    const PRED = 'id title status createdAt endedAt predictionWindowSeconds winningOutcome { id } outcomes { id title color totalPoints totalUsers }';
    const d = await D().gql(`query($l: String!) { channel(name: $l) {
      goals(states: [ACTIVE]) { edges { node { id description contributionType currentContributions targetContributions } } }
      hypeTrain { execution { id expiresAt endedAt progress { level { value } progression goal remainingSeconds } } }
      activePredictionEvents { ${PRED} } lockedPredictionEvents { ${PRED} } resolvedPredictionEvents(first: 1) { edges { node { ${PRED} } } } }
      user(login: $l) { viewablePoll { id title status startedAt durationSeconds remainingDurationMilliseconds totalVoters choices { title votes { total } } } } }`, { l: login });
    const c = D().dig(d, 'channel') || {}, now = Date.now();
    const p = D().dig(d, 'user', 'viewablePoll');
    const poll = p ? { id: p.id, title: p.title || '', status: p.status, voters: p.totalVoters || 0,
      endsAt: p.remainingDurationMilliseconds != null ? now + p.remainingDurationMilliseconds : (Date.parse(p.startedAt) || now) + (p.durationSeconds || 0) * 1000,
      choices: (p.choices || []).map(x => ({ title: x.title, votes: D().dig(x, 'votes', 'total') || 0 })) } : null;
    const e = (c.activePredictionEvents || [])[0] || (c.lockedPredictionEvents || [])[0] || D().dig(c, 'resolvedPredictionEvents', 'edges', 0, 'node');
    const prediction = e ? { id: e.id, title: e.title || '', status: e.status, endsAt: (Date.parse(e.createdAt) || now) + (e.predictionWindowSeconds || 0) * 1000,
      endedAt: Date.parse(e.endedAt) || null, winner: D().dig(e, 'winningOutcome', 'id') || null,
      outcomes: (e.outcomes || []).map(o => ({ id: o.id, title: o.title || '', color: o.color, points: o.totalPoints || 0, users: o.totalUsers || 0 })) } : null;
    const x = D().dig(c, 'hypeTrain', 'execution');
    const hypeTrain = x && !x.endedAt ? { level: D().dig(x, 'progress', 'level', 'value') || 1, progress: D().dig(x, 'progress', 'progression') || 0,
      goal: D().dig(x, 'progress', 'goal') || 0, endsAt: Date.parse(x.expiresAt) || now + (D().dig(x, 'progress', 'remainingSeconds') || 0) * 1000 } : null;
    const goals = (D().dig(c, 'goals', 'edges') || []).map(g => ({ id: g.node.id, description: g.node.description || '', kind: g.node.contributionType || '',
      current: g.node.currentContributions || 0, target: g.node.targetContributions || 0 }));
    return { poll, prediction, hypeTrain, goals };
  }

  // A channel's top supporters (the line at the top of Twitch's chat): { period (DAY, WEEK,
  // MONTH, ALLTIME: the channel's choice), gifts: [entry] (subscriptions gifted), bits:
  // [entry] (Bits cheered) }, each the top 3: entry { rank, score, login, name, avatar }.
  async function leaderboards(login) {
    const ENTRY = 'items { edges { node { rank score user { login displayName profileImageURL(width: 50) } } } }';
    const d = await D().gql(`query($l: String!) { user(login: $l) { channel { leaderboardTimePeriod
      leaderboardSet(first: 3) { bits { ${ENTRY} } subGift { ${ENTRY} } } } } }`, { l: login });
    const c = D().dig(d, 'user', 'channel') || {};
    const list = kind => (D().dig(c, 'leaderboardSet', kind, 'items', 'edges') || []).map(e => e.node).filter(n => n && n.user)
      .map(n => ({ rank: n.rank, score: n.score || 0, login: n.user.login, name: n.user.displayName || n.user.login, avatar: n.user.profileImageURL || '' }));
    return { period: c.leaderboardTimePeriod || '', gifts: list('subGift'), bits: list('bits') };
  }

  // Stream Together partners (the other channels in its collaboration): [{ login, name, avatar, viewers }].
  async function partners(channelId) {
    const d = await D().gql('query($c: ID!) { collaborationGroupByChannel(channelID: $c) { collaborators { user { id login displayName profileImageURL(width: 70) stream { viewersCount } } } } }', { c: channelId });
    return (D().dig(d, 'collaborationGroupByChannel', 'collaborators') || []).map(c => c.user).filter(u => u && u.id !== channelId)
      .map(u => ({ login: u.login, name: u.displayName, avatar: u.profileImageURL || '', viewers: D().dig(u, 'stream', 'viewersCount') || 0 }));
  }

  // The signed-in viewer here: { points, bonusReady, name (the channel's name for its points,
  // '' for Twitch's default), image (their icon, or ''), rewards: [{ id, title, cost, image,
  // color, on (switched on), paused, inStock, enabled (all three), input (asks for text), bits (paid
  // with Bits, not points: its price in Bits; 0 for a points reward) }] (the channel's own rewards, cheapest first; enabled: on, not paused, in
  // stock) } (twitchPage claims the bonus), or null signed out.
  async function points(login) {
    if (!D().signedIn()) return null;
    const d = await D().gql(`query($l: String!) { channel(name: $l) { self { communityPoints { balance availableClaim { id } } }
      communityPointsSettings { name image { url url2x } customRewards { id title cost pricingType bitsCost isEnabled isPaused isInStock isUserInputRequired image { url url2x } defaultImage { url url2x } backgroundColor } } } }`, { l: login });
    const c = D().dig(d, 'channel', 'self', 'communityPoints');
    if (!c) return null;
    const s = D().dig(d, 'channel', 'communityPointsSettings') || {};
    const pic = i => (i && (i.url2x || i.url)) || '';
    const rewards = (s.customRewards || []).map(r => ({ id: r.id, title: r.title || '', cost: r.cost || 0, image: pic(r.image) || pic(r.defaultImage),
      color: r.backgroundColor || '', on: !!r.isEnabled, paused: !!r.isPaused, inStock: r.isInStock !== false,
      bits: r.pricingType === 'BITS' ? (r.bitsCost || 0) : 0,   // (a reward paid with Bits: its cost in points reads 0)
      enabled: !!r.isEnabled && !r.isPaused && r.isInStock !== false, input: !!r.isUserInputRequired })).sort((a, b) => a.cost - b.cost);
    return { points: c.balance || 0, bonusReady: !!c.availableClaim, name: s.name || '', image: pic(s.image), rewards };
  }
  // The viewer's watch streaks: [{ login, name, value, state }] (signed out: []).
  async function streaks() {
    if (!D().signedIn()) return [];
    const d = await D().gql('query { batchGetWatchStreaks(filter: ALL) { channel { displayName owner { login } } value isSuspended state } }');
    return (d.batchGetWatchStreaks || []).map(s => ({ login: D().dig(s, 'channel', 'owner', 'login') || '', name: D().dig(s, 'channel', 'displayName') || '', value: s.value || 0, state: s.state, suspended: !!s.isSuspended }));
  }
  // Drops in progress: [{ campaign, game, gameSlug, endsAt, drops: [{ name, image, watched, required, claimed }] }] (signed out: []).
  async function drops() {
    if (!D().signedIn()) return [];
    const d = await D().gql(`query { currentUser { inventory { dropCampaignsInProgress { name game { displayName slug } endAt
      timeBasedDrops { name requiredMinutesWatched self { currentMinutesWatched isClaimed } benefitEdges { benefit { imageAssetURL } } } } } } }`);
    return (D().dig(d, 'currentUser', 'inventory', 'dropCampaignsInProgress') || []).map(c => ({ campaign: c.name, game: D().dig(c, 'game', 'displayName') || '', gameSlug: D().dig(c, 'game', 'slug') || '', endsAt: Date.parse(c.endAt) || null,
      drops: (c.timeBasedDrops || []).map(x => ({ name: x.name, image: D().dig(x, 'benefitEdges', 0, 'benefit', 'imageAssetURL') || '', watched: D().dig(x, 'self', 'currentMinutesWatched') || 0,
        required: x.requiredMinutesWatched || 0, claimed: !!D().dig(x, 'self', 'isClaimed') })) }));
  }

  ns.twitchChannel = { channel, videos, clips, videoOf, clipOf, extensions, schedule, vod, storyboard, clip, goals, poll, happenings, leaderboards, partners, points, streaks, drops };
})(globalThis.__streamxr = globalThis.__streamxr || {});
