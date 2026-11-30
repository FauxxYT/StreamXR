// Twitch chat (docs/twitch.md, "Live chat in full"): the live chat over Twitch's chat
// socket (IRC; anonymous to read, the signed-in user's token to send), its messages as plain
// objects, the last 50 messages, badges, emotes, cheer pictures, blocked users, and a VOD's
// chat replay. Knows nothing about VR: the provider turns these into the shell's chat items.
(function (ns) {
  'use strict';

  const D = () => ns.twitchData;
  const SOCKET = 'wss://irc-ws.chat.twitch.tv:443';

  // ---------------------------------------------------------------- parsing a line
  // IRC tag values escape ';' ' ' '\' CR LF as \: \s \\ \r \n.
  const unescape = v => String(v || '').replace(/\\(.)/g, (_, c) => ({ ':': ';', s: ' ', '\\': '\\', r: '\r', n: '\n' }[c] || c));
  // '@a=1;b=2 :prefix CMD #chan :text' -> { tags, prefix, command, params, text }.
  function parseLine(line) {
    let rest = line, tags = {};
    if (rest[0] === '@') {
      const i = rest.indexOf(' ');
      for (const kv of rest.slice(1, i).split(';')) { const j = kv.indexOf('='); tags[j < 0 ? kv : kv.slice(0, j)] = j < 0 ? '' : unescape(kv.slice(j + 1)); }
      rest = rest.slice(i + 1);
    }
    let prefix = '';
    if (rest[0] === ':') { const i = rest.indexOf(' '); prefix = rest.slice(1, i); rest = rest.slice(i + 1); }
    const t = rest.indexOf(' :');
    const text = t >= 0 ? rest.slice(t + 2) : null;
    const params = (t >= 0 ? rest.slice(0, t) : rest).split(' ').filter(Boolean);
    return { tags, prefix, command: params.shift() || '', params, text };
  }
  // 'subscriber/12,premium/1' -> [{ setID: 'subscriber', version: '12' }, …]
  const badgesOf = s => String(s || '').split(',').filter(Boolean).map(b => { const [setID, version] = b.split('/'); return { setID, version: version || '1' }; });
  // '25:0-4,12-16/1902:6-10' -> [{ id, start, end }] (positions in the text's characters), sorted.
  function emotesOf(s) {
    const out = [];
    for (const part of String(s || '').split('/').filter(Boolean)) {
      const [id, ranges] = part.split(':');
      for (const r of (ranges || '').split(',')) { const [a, b] = r.split('-').map(Number); if (!isNaN(a)) out.push({ id, start: a, end: b }); }
    }
    return out.sort((x, y) => x.start - y.start);
  }
  // 'gifs=0-22|<id>|<url>' -> [{ start, end, id, url }]
  const gifsOf = s => String(s || '').split(',').filter(Boolean).map(g => { const [range, id, ...u] = g.split('|'); const [a, b] = range.split('-').map(Number); return { start: a, end: b, id, url: u.join('|') }; });
  // The filter categories a message carries ('8-10:P.0,…' -> ['P']): A harassment, I identity,
  // S sexual, P profanity (the viewer's Chat Filters hide those).
  const flagsOf = s => [...new Set(String(s || '').split(',').map(f => (/:([AISP])\./.exec(f) || [])[1]).filter(Boolean))];

  // One line -> a message object, or null for lines that aren't for the chat (PING, joins…):
  //   { kind: 'message', id, channel, user: { id, login, name, color }, badges, badgeInfo,
  //     text, action (a /me), emotes, gifs, flags, bits, first, highlighted, effect
  //     (an animated message's id), reward (a channel-points reward id), reply: null | { id,
  //     login, name, body, threadId }, shared (the partner channel's room id in a shared
  //     chat), time (ms) }
  //   { kind: 'event', type (msg-id: sub, resub, subgift, submysterygift, raid, announcement,
  //     viewermilestone …), system (Twitch's own sentence), params ({ months, recipient … }
  //     from msg-param-*), …the message fields above (the user's own words in text) }
  //   { kind: 'delete', id }  { kind: 'clear', userId (null: the whole chat), duration (s; null: a ban) }
  //   { kind: 'room', followersOnly (minutes; -1 off), slow (s), subsOnly, emoteOnly, uniqueChat }
  //   { kind: 'self', badges, name, color, lastId (a message of ours Twitch took) }
  //   { kind: 'notice', type (msg-id), text }
  function toMessage(p) {
    const tg = p.tags, ch = (p.params[0] || '').replace(/^#/, '');
    const base = () => {
      let text = p.text || '', action = false;
      const m = /^\u0001ACTION (.*)\u0001$/.exec(text);
      if (m) { text = m[1]; action = true; }
      const login = tg.login || (p.prefix.split('!')[0] || '');
      return {
        id: tg.id || '', channel: ch, user: { id: tg['user-id'] || '', login, name: tg['display-name'] || login, color: tg.color || '' },
        badges: badgesOf(tg.badges), badgeInfo: badgesOf(tg['badge-info']), text, action,
        emotes: emotesOf(tg.emotes), gifs: gifsOf(tg.gifs), flags: flagsOf(tg.flags),
        bits: tg.bits ? +tg.bits : 0, first: tg['first-msg'] === '1', highlighted: tg['msg-id'] === 'highlighted-message',
        effect: tg['animation-id'] || null, reward: tg['custom-reward-id'] || null,
        reply: tg['reply-parent-msg-id'] ? { id: tg['reply-parent-msg-id'], login: tg['reply-parent-user-login'] || '', name: tg['reply-parent-display-name'] || '',
          body: tg['reply-parent-msg-body'] || '', threadId: tg['reply-thread-parent-msg-id'] || null } : null,
        shared: tg['source-room-id'] && tg['source-room-id'] !== tg['room-id'] ? tg['source-room-id'] : null,
        time: tg['tmi-sent-ts'] ? +tg['tmi-sent-ts'] : Date.now(),
      };
    };
    switch (p.command) {
      case 'PRIVMSG': return { kind: 'message', ...base() };
      case 'USERNOTICE': {
        const params = {};
        for (const k of Object.keys(tg)) if (k.startsWith('msg-param-')) params[k.slice(10)] = tg[k];
        return { kind: 'event', type: tg['msg-id'] || '', system: tg['system-msg'] || '', params, ...base() };
      }
      case 'CLEARMSG': return { kind: 'delete', id: tg['target-msg-id'] || '', channel: ch };
      case 'CLEARCHAT': return { kind: 'clear', channel: ch, userId: tg['target-user-id'] || null, duration: tg['ban-duration'] ? +tg['ban-duration'] : null };
      case 'ROOMSTATE': {
        const n = k => (tg[k] != null ? +tg[k] : undefined);
        return { kind: 'room', channel: ch, followersOnly: n('followers-only'), slow: n('slow'), subsOnly: tg['subs-only'] != null ? tg['subs-only'] === '1' : undefined,
          emoteOnly: tg['emote-only'] != null ? tg['emote-only'] === '1' : undefined, uniqueChat: tg.r9k != null ? tg.r9k === '1' : undefined };
      }
      case 'USERSTATE': return { kind: 'self', channel: ch, badges: badgesOf(tg.badges), name: tg['display-name'] || '', color: tg.color || '', lastId: tg.id || null };
      case 'NOTICE': return { kind: 'notice', channel: ch, type: tg['msg-id'] || '', text: p.text || '' };
      default: return null;
    }
  }

  // A message's text in pieces for drawing: [{ text } | { emote: id } | { gif: url, label }],
  // its emotes and GIFs cut out of the text (Twitch counts their places in characters).
  function pieces(msg) {
    const chars = Array.from(msg.text || ''), marks = [
      ...(msg.emotes || []).map(e => ({ ...e, emote: e.id })),
      ...(msg.gifs || []).map(g => ({ start: g.start, end: g.end, gif: g.url })),
    ].sort((a, b) => a.start - b.start);
    const out = [];
    let at = 0;
    for (const m of marks) {
      if (m.start < at) continue;
      if (m.start > at) out.push({ text: chars.slice(at, m.start).join('') });
      const label = chars.slice(m.start, m.end + 1).join('');
      out.push(m.emote ? { emote: m.emote, label } : { gif: m.gif, label });
      at = m.end + 1;
    }
    if (at < chars.length) out.push({ text: chars.slice(at).join('') });
    return out;
  }

  // ---------------------------------------------------------------- the live chat
  // One channel's live chat. opts: { onMessage(msg), onStatus(status: 'connecting' |
  // 'joined' | 'closed'), signedIn (send with the user's token; default: when signed in) }.
  // Returns { join(login), send(text, replyToId) -> Promise<{ ok, type?, text? }>, close(),
  // status() }. Reconnects by itself (waits growing to 30 s) until close().
  function connect(opts = {}) {
    const auth = opts.signedIn != null ? opts.signedIn : D().signedIn();
    let ws = null, login = null, status = 'closed', closed = false, wait = 1000, me = null;
    const pending = [];                                     // sends waiting for Twitch's answer
    const setStatus = s => { status = s; if (opts.onStatus) try { opts.onStatus(s); } catch (_) { /* theirs */ } };
    const emit = m => { if (m && opts.onMessage) try { opts.onMessage(m); } catch (err) { ns.log.warn('[streamxr] Twitch chat handler failed:', err); } };

    async function myLogin() {
      if (me || !auth) return me;
      const d = await D().gql('query { currentUser { login } }');
      return (me = D().dig(d, 'currentUser', 'login') || null);
    }
    async function open() {
      if (closed) return;
      setStatus('connecting');
      const nick = auth ? await myLogin().catch(() => null) : null;
      const s = new WebSocket(SOCKET);
      ws = s;
      s.onopen = () => {
        s.send('CAP REQ :twitch.tv/tags twitch.tv/commands');
        if (nick) { s.send(`PASS oauth:${D().token()}`); s.send(`NICK ${nick}`); }
        else { s.send('PASS SCHMOOPIIE'); s.send(`NICK justinfan${Math.floor(10000 + Math.random() * 89999)}`); }
        if (login) s.send(`JOIN #${login}`);
      };
      s.onmessage = ev => {
        for (const line of String(ev.data).split('\r\n')) {
          if (!line) continue;
          if (line.startsWith('PING')) { s.send('PONG :tmi.twitch.tv'); continue; }
          const p = parseLine(line);
          if (p.command === 'JOIN' && login && p.params[0] === `#${login}`) { wait = 1000; setStatus('joined'); continue; }
          const m = toMessage(p);
          if (!m) continue;
          if (m.kind === 'self' && m.lastId && pending.length) pending.shift().resolve({ ok: true, id: m.lastId });
          if (m.kind === 'notice' && pending.length && !/_on$|_off$/.test(m.type)) pending.shift().resolve({ ok: false, type: m.type, text: m.text });
          emit(m);
        }
      };
      s.onclose = () => {
        if (ws !== s) return;
        ws = null; setStatus('closed');
        while (pending.length) pending.shift().resolve({ ok: false, type: 'disconnected' });
        if (!closed) { D().sleep(wait).then(open); wait = Math.min(30000, wait * 2); }
      };
    }
    function join(next) {
      next = String(next || '').toLowerCase();
      if (next === login) return;
      if (ws && ws.readyState === 1) { if (login) ws.send(`PART #${login}`); if (next) ws.send(`JOIN #${next}`); }
      login = next;
      if (!ws && next) open();
    }
    // Send `text` (signed in), or a reply to message `replyToId`. "/me …" is sent as an
    // action; other "/" commands are Twitch page features: refused here ({ ok: false, type:
    // 'command' }). Resolves when Twitch takes it or says why not (a NOTICE).
    function send(text, replyToId = null) {
      text = String(text || '').trim();
      if (!text) return Promise.resolve({ ok: false, type: 'empty' });
      if (!auth || !ws || ws.readyState !== 1 || !login) return Promise.resolve({ ok: false, type: auth ? 'disconnected' : 'signedOut' });
      const me_ = /^\/me\s+([\s\S]+)/.exec(text);
      if (!me_ && text[0] === '/') return Promise.resolve({ ok: false, type: 'command' });
      const body = me_ ? `\u0001ACTION ${me_[1]}\u0001` : text;
      return new Promise(resolve => {
        const entry = { resolve };
        pending.push(entry);
        ws.send(`${replyToId ? `@reply-parent-msg-id=${replyToId} ` : ''}PRIVMSG #${login} :${body}`);
        D().sleep(6000).then(() => { const i = pending.indexOf(entry); if (i >= 0) { pending.splice(i, 1); resolve({ ok: false, type: 'timeout' }); } });
      });
    }
    function close() { closed = true; login = null; if (ws) { const s = ws; ws = null; try { s.close(); } catch (_) { /* gone */ } } setStatus('closed'); }
    return { join, send, close, status: () => status, signedIn: () => auth };
  }

  // ---------------------------------------------------------------- around the chat
  // The channel's last 50 messages (what Twitch's chat opens with), oldest first, as
  // message objects (kind 'message'; emotes as { id, start, end } from the fragments).
  // Signed in only (Twitch answers "unauthenticated" otherwise): [] signed out, and the chat
  // fills from the messages that arrive.
  async function history(login) {
    if (!D().signedIn()) return [];
    const d = await D().gql(`query($l: String!) { channel(name: $l) { recentChatMessages { id sentAt deletedAt
      content { text fragments { text content { __typename ... on Emote { id } } } }
      sender { id login displayName chatColor } senderBadges { setID version } parentMessage { id sender { login displayName } } } } }`, { l: login });
    return (D().dig(d, 'channel', 'recentChatMessages') || []).filter(m => !m.deletedAt).map(m => {
      const emotes = [];
      let at = 0;
      for (const f of D().dig(m, 'content', 'fragments') || []) {
        const n = Array.from(f.text || '').length;
        if (f.content && f.content.__typename === 'Emote') emotes.push({ id: f.content.id, start: at, end: at + n - 1 });
        at += n;
      }
      const s = m.sender || {};
      return { kind: 'message', id: m.id, channel: login, user: { id: s.id || '', login: s.login || '', name: s.displayName || s.login || '', color: s.chatColor || '' },
        badges: m.senderBadges || [], badgeInfo: [], text: D().dig(m, 'content', 'text') || '', action: false, emotes, gifs: [], flags: [], bits: 0,
        first: false, highlighted: false, effect: null, reward: null, shared: null, time: Date.parse(m.sentAt) || Date.now(),
        reply: m.parentMessage ? { id: m.parentMessage.id, login: D().dig(m, 'parentMessage', 'sender', 'login') || '', name: D().dig(m, 'parentMessage', 'sender', 'displayName') || '', body: '', threadId: null } : null };
    });
  }

  // Badge pictures: Twitch's global ones and channel `login`'s own (subscriber months, bits
  // tiers …), as a Map 'setID/version' -> { title, image } (the channel's win).
  async function badges(login) {
    const d = await D().gql(`query($l: String!) { badges { setID version title imageURL(size: DOUBLE) }
      user(login: $l) { broadcastBadges { setID version title imageURL(size: DOUBLE) } } }`, { l: login });
    const map = new Map();
    for (const b of [...(d.badges || []), ...(D().dig(d, 'user', 'broadcastBadges') || [])]) map.set(`${b.setID}/${b.version}`, { title: b.title, image: b.imageURL });
    return map;
  }

  // The emotes the signed-in user can send in a channel (by its id), by set: [{ owner (a
  // channel's name, or null for Twitch's own), emotes: [{ id, token, type, animated }] }];
  // signed out: [] (no chatting, so no picker).
  async function emoteSets(channelId) {
    const d = await D().gql(`query($c: ID!) { channel(id: $c) { self { availableEmoteSetsPaginated(pageLimit: 350) { edges { node {
      id owner { displayName } emotes { id token type assetType } } } } } } }`, { c: channelId });
    return (D().dig(d, 'channel', 'self', 'availableEmoteSetsPaginated', 'edges') || []).map(e => ({
      owner: D().dig(e, 'node', 'owner', 'displayName') || null,
      emotes: (D().dig(e, 'node', 'emotes') || []).map(x => ({ id: x.id, token: x.token, type: x.type, animated: x.assetType === 'ANIMATED' })),
    }));
  }

  // Cheer pictures: prefix (lowercase) -> tiers [bits …] (highest last), Twitch's and channel
  // `login`'s own; cheerImage(cheers, word) -> { url, color, bits } for a word like
  // 'Cheer500' (null when it isn't one).
  async function cheermotes(login) {
    const d = await D().gql(`query($l: String!) { cheerConfig { displayConfig { colors { bits color } } groups { templateURL nodes { prefix tiers { bits } } } }
      user(login: $l) { cheer { cheerGroups { templateURL nodes { prefix tiers { bits } } } } } }`, { l: login });
    const prefixes = new Map(), colors = (D().dig(d, 'cheerConfig', 'displayConfig', 'colors') || []).sort((a, b) => a.bits - b.bits);
    const groups = [...(D().dig(d, 'cheerConfig', 'groups') || []), ...(D().dig(d, 'user', 'cheer', 'cheerGroups') || [])];
    for (const g of groups) for (const n of g.nodes || []) prefixes.set(n.prefix.toLowerCase(), { template: g.templateURL, tiers: (n.tiers || []).map(t => t.bits).sort((a, b) => a - b) });
    return { prefixes, colors };
  }
  function cheerImage(cheers, word, animated = false) {
    const m = /^([a-z]+?)(\d+)$/i.exec(word || '');
    const c = m && cheers && cheers.prefixes.get(m[1].toLowerCase());
    if (!c) return null;
    const bits = +m[2], tier = [...c.tiers].reverse().find(t => t <= bits) || c.tiers[0];
    const color = ([...cheers.colors].reverse().find(x => x.bits <= tier) || {}).color || null;
    const url = c.template.replace('PREFIX', m[1].toLowerCase()).replace('BACKGROUND', 'dark').replace('ANIMATION', animated ? 'animated' : 'static')
      .replace('TIER', tier).replace('SCALE', '2').replace('EXTENSION', animated ? 'gif' : 'png');
    return { url, color, bits };
  }

  // The channel's pinned message (by the channel's id), or null: { id, by (who pinned it),
  // endsAt (ms, or null: until unpinned), message (a message object, kind 'message') }. Changes
  // arrive on the live topic pinned-chat-updates-v1.<channel id> (ask again then).
  async function pinned(channelId) {
    const d = await D().gql(`query($c: ID!) { channel(id: $c) { pinnedChatMessages(first: 1) { edges { node { id startsAt endsAt pinnedBy { displayName }
      pinnedMessage { id sender { id login displayName chatColor } content { text fragments { text content { __typename ... on Emote { id } } } } } } } } } }`, { c: channelId });
    const n = D().dig(d, 'channel', 'pinnedChatMessages', 'edges', 0, 'node');
    const m = n && n.pinnedMessage;
    if (!m) return null;
    const endsAt = Date.parse(n.endsAt) || null;
    if (endsAt && endsAt < Date.now()) return null;
    const emotes = [];
    let at = 0;
    for (const f of D().dig(m, 'content', 'fragments') || []) {
      const len = Array.from(f.text || '').length;
      if (f.content && f.content.__typename === 'Emote') emotes.push({ id: f.content.id, start: at, end: at + len - 1 });
      at += len;
    }
    const s = m.sender || {};
    return { id: n.id, by: D().dig(n, 'pinnedBy', 'displayName') || '', endsAt,
      message: { kind: 'message', id: m.id, channel: '', user: { id: s.id || '', login: s.login || '', name: s.displayName || s.login || '', color: s.chatColor || '' },
        badges: [], badgeInfo: [], text: D().dig(m, 'content', 'text') || '', action: false, emotes, gifs: [], flags: [], bits: 0, first: false,
        highlighted: false, effect: null, reward: null, reply: null, shared: null, time: Date.parse(n.startsAt) || 0 } };
  }

  // ---------------------------------------------------------------- the viewer's chat settings
  // Twitch keeps them in the page's localStorage (this browser, not the account; checked
  // 2026-11-10): `chatSettings` (JSON: viewerChatFilterEnabled, viewerChatFilterSettings { A, I,
  // P, S }, repliesAppearancePreference 'expanded' | 'minimum', showTimestamps,
  // enableMessageEffects, fontSizePreference …) and separate 'true' / 'false' keys
  // (gifsEnabled, emoteAnimationsEnabled, gifAnimationsEnabled). settings() reads them, with
  // Twitch's defaults; saveSetting(name, value) writes one back the same way, so Twitch's page
  // shows it the next time it loads. Names: filter, filterKinds ({ A, I, S, P }), replies, size
  // ('small' | 'default' | 'bigger' | 'biggest'), animEmotes (emoteAnimationsEnabled: emotes and cheers
  // move), animGifs (gifAnimationsEnabled),
  // timestamps, gifs.
  const SIZES = ['small', 'default', 'bigger', 'biggest'];   // Twitch's chat text sizes (fontSizePreference)
  const CHAT_DEFAULTS = { viewerChatFilterEnabled: false, viewerChatFilterSettings: { A: true, I: true, P: false, S: true }, repliesAppearancePreference: 'expanded', showTimestamps: false };
  function chatSettingsRaw() { try { return { ...CHAT_DEFAULTS, ...(JSON.parse(localStorage.getItem('chatSettings') || '{}') || {}) }; } catch (_) { return { ...CHAT_DEFAULTS }; } }
  const flagKey = k => { try { return localStorage.getItem(k) !== 'false'; } catch (_) { return true; } };   // (missing: on, Twitch's default)
  function settings() {
    const c = chatSettingsRaw();
    return { filter: !!c.viewerChatFilterEnabled, filterKinds: { ...CHAT_DEFAULTS.viewerChatFilterSettings, ...(c.viewerChatFilterSettings || {}) },
      replies: c.repliesAppearancePreference === 'minimum' ? 'minimum' : 'expanded', timestamps: !!c.showTimestamps, gifs: flagKey('gifsEnabled'),
      size: SIZES.includes(c.fontSizePreference) ? c.fontSizePreference : 'default',
      animEmotes: flagKey('emoteAnimationsEnabled'), animGifs: flagKey('gifAnimationsEnabled') };
  }
  function saveSetting(name, value) {
    try {
      if (name === 'gifs') { localStorage.setItem('gifsEnabled', String(!!value)); return; }
      if (name === 'animEmotes') { localStorage.setItem('emoteAnimationsEnabled', String(!!value)); return; }
      if (name === 'animGifs') { localStorage.setItem('gifAnimationsEnabled', String(!!value)); return; }
      const c = chatSettingsRaw();
      if (name === 'filter') c.viewerChatFilterEnabled = !!value;
      else if (name === 'filterKinds') c.viewerChatFilterSettings = { ...c.viewerChatFilterSettings, ...value };
      else if (name === 'replies') c.repliesAppearancePreference = value === 'minimum' ? 'minimum' : 'expanded';
      else if (name === 'timestamps') c.showTimestamps = !!value;
      else if (name === 'size') { if (!SIZES.includes(value)) return; c.fontSizePreference = value; }
      else return;
      localStorage.setItem('chatSettings', JSON.stringify(c));
    } catch (_) { /* storage blocked: the change holds for this session only (the caller keeps it) */ }
  }

  // The signed-in user's blocked users' ids (their messages are hidden), or [] signed out.
  async function blocked() {
    if (!D().signedIn()) return [];
    const d = await D().gql('query { currentUser { blockedUsers { id } } }');
    return (D().dig(d, 'currentUser', 'blockedUsers') || []).map(u => u.id);
  }

  // ---------------------------------------------------------------- a VOD's chat replay
  // The messages around `offset` seconds into VOD `videoId` (a batch of about 50, starting a
  // little before it): [{ …message fields, offset (s) }]. The next batch: ask again from the
  // last one's offset + 1 and drop ids already held (asking by cursor needs Twitch's token).
  async function replay(videoId, offset) {
    const d = await D().gql(`query($v: ID!, $o: Int!) { video(id: $v) { comments(contentOffsetSeconds: $o) { edges { node {
      id createdAt contentOffsetSeconds commenter { id login displayName }
      message { userColor userBadges { setID version } fragments { text emote { emoteID } } } } } pageInfo { hasNextPage } } } }`,
    { v: String(videoId), o: Math.max(0, Math.floor(offset)) });
    const c = D().dig(d, 'video', 'comments');
    return { more: !!D().dig(c, 'pageInfo', 'hasNextPage'), messages: (D().dig(c, 'edges') || []).map(e => {
      const n = e.node || {}, who = n.commenter || {}, emotes = [];
      let at = 0, text = '';
      for (const f of D().dig(n, 'message', 'fragments') || []) {
        const len = Array.from(f.text || '').length;
        if (f.emote && f.emote.emoteID) emotes.push({ id: f.emote.emoteID, start: at, end: at + len - 1 });
        text += f.text || ''; at += len;
      }
      return { kind: 'message', id: n.id, offset: n.contentOffsetSeconds, user: { id: who.id || '', login: who.login || '', name: who.displayName || who.login || '', color: D().dig(n, 'message', 'userColor') || '' },
        badges: D().dig(n, 'message', 'userBadges') || [], badgeInfo: [], text, action: false, emotes, gifs: [], flags: [], bits: 0, first: false,
        highlighted: false, effect: null, reward: null, reply: null, shared: null, time: Date.parse(n.createdAt) || 0 };
    }) };
  }

  ns.twitchChat = { parseLine, toMessage, pieces, connect, history, badges, emoteSets, cheermotes, cheerImage, pinned, blocked, replay, settings, saveSetting };
})(globalThis.__streamxr = globalThis.__streamxr || {});
