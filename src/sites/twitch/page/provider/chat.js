// Twitch's "Chat" panel (Info style, 'chat' content), in the right zone, staying up while the
// rest of the panels fade (`stays`). Reading only for now (sending, replies, the Commands popup
// and emotes come next: docs/twitch.md, build step 3).
//   Live (a channel's page, live or offline): Twitch's chat socket (twitch-chat.js connect(),
//   anonymous or signed in), with the last 50 messages first when signed in (Twitch gives them
//   only then); badges (the channel's and Twitch's), emotes, cheers (their pictures), GIFs (a
//   still picture), replies and first messages (a grey line above), Highlighted messages,
//   subs, gifts, raids, announcements and watch streaks as cards, Twitch's notices (mode
//   changes) in grey; a deleted message, or a timed-out or banned user's, says so; messages
//   from people you blocked are left out; the pinned message in the banner (kept up to date
//   from the live topic pinned-chat-updates-v1); a raid this channel is making as a card with
//   its countdown (the provider's state). Names in the user's color, lightened where it
//   would be hard to read on the dark panel; no pictures (Twitch's chat has none).
//   VOD (a past broadcast or highlight): the chat replay, following the video: fetched ahead
//   in batches (twitchChat.replay, by time), each message shown when the video reaches it, so
//   a pause stops the chat; a jump back, or ahead past SEEK_AHEAD_S, starts it again there.
//   Pointing at a message shows its time in the video, a button that jumps there.
// The list follows the newest message; scrolling back pauses it (new ones are counted) until
// you scroll to the end or press "jump to newest". A panel controller: see panels.js.
//   frame.st used: chat (the provider's: { mode: 'live', login, channelId } | { mode: 'replay',
//   videoId, login, channelId, position (s), clip (a clip is playing: no jumping) } | null),
//   raid ({ name, endsAt, startedAt } | null).
//   actions used: seekVod(seconds) (a replay's "jump here").
(function (ns) {
  'use strict';

  const MAX_ITEMS = 150;            // messages kept while following (more while paused, up to MAX_PAUSED)
  const MAX_PAUSED = 600;
  const RESTART_MS = 30000;         // closed longer than this: start afresh when reopened
  const READY_MS = 2500;            // live: wait at most this long for the badges before showing messages
  const REPLAY_AHEAD_S = 20;        // a replay: fetch more while less than this waits ahead of the video
  const SEEK_BACK_S = 3, SEEK_AHEAD_S = 30;   // the video jumping back / ahead more than this is a seek
  const RETRY_MS = 5000;            // a replay batch that failed: try again after this
  const tr = (key, vars) => ns.i18n.t(key, vars);   // words in the interface language (strings-en.js)
  const C = () => ns.twitchChat, D = () => ns.twitchData;

  // ------------------------------------------------------------ names' colors
  // Twitch's default name colors (for users who never picked one; Twitch picks one by user).
  const DEFAULT_COLORS = ['#FF0000', '#0000FF', '#008000', '#B22222', '#FF7F50', '#9ACD32', '#FF4500', '#2E8B57',
    '#DAA520', '#D2691E', '#5F9EA0', '#1E90FF', '#FF69B4', '#8A2BE2', '#00FF7F'];
  const hashOf = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
  const readableCache = new Map();
  // A name's color, lightened toward white until it reads on the dark panel (as Twitch's
  // "Readable colors" does): '#rrggbb'.
  function nameColor(user) {
    const hex = /^#[0-9a-f]{6}$/i.test(user.color || '') ? user.color.toUpperCase() : DEFAULT_COLORS[hashOf(user.login || user.name) % DEFAULT_COLORS.length];
    if (readableCache.has(hex)) return readableCache.get(hex);
    let [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    const lum = () => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    for (let i = 0; i < 12 && lum() < 0.18; i++) { r += (255 - r) * 0.18; g += (255 - g) * 0.18; b += (255 - b) * 0.18; }
    const out = '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
    readableCache.set(hex, out);
    return out;
  }

  // ------------------------------------------------------------ cards
  // The event cards' colors (Twitch Purple for subs and gifts; announcements in their own).
  const PURPLE = '#9147FF', ON = '#FFFFFF';
  const ANNOUNCE = { PRIMARY: PURPLE, PURPLE, BLUE: '#1F69FF', GREEN: '#00A35B', ORANGE: '#E07000' };
  const SUBS = new Set(['sub', 'resub', 'subgift', 'submysterygift', 'giftpaidupgrade', 'primepaidupgrade', 'anongiftpaidupgrade',
    'standardpayforward', 'communitypayforward', 'onetapgiftredeemed']);

  // A replay message's time in the video: "1:02:03".
  function clock(t) {
    t = Math.max(0, Math.floor(t || 0));
    const s = t % 60, m = Math.floor(t / 60) % 60, h = Math.floor(t / 3600), ss = String(s).padStart(2, '0');
    return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
  }

  function create(host) {
    // The chat being shown: { key (what it's for), mode ('live' | 'replay'), login, channelId,
    // items, ids, byUser (user id -> items), banner, status ('loading' | 'live' | 'error'),
    // version (changes with what's shown), conn (live: the socket), ready (live: badges loaded),
    // waiting (live: messages held until ready), badges (Map), cheers, blocked (Set), stop
    // (live: the pinned topic's stop()); a replay also: queue (fetched, not shown yet, by
    // offset), fetchedTo (s), more, busy, due (ms), lastT (s) }
    let chat = null, lastOpen = 0;
    let follow = true, frozen = null, unseen = 0, scroll = 0;

    // ---------------------------------------------------------- messages -> items
    // A message's words, emotes, GIFs and cheers as the chat style's runs.
    function runsOf(msg, c) {
      const out = [];
      for (const p of C().pieces(msg)) {
        if (p.emote) out.push({ image: D().emoteUrl(p.emote, 2), label: p.label });
        else if (p.gif) out.push({ image: String(p.gif).replace(/giphy\.gif(\?|$)/, 'giphy_s.gif$1'), label: p.label });   // (a still picture of it)
        else if (msg.bits && c.cheers) {
          for (const word of p.text.split(/(\s+)/)) {
            const ch = word.trim() && C().cheerImage(c.cheers, word);
            out.push(ch ? { image: ch.url, label: word } : { text: word });
          }
        } else out.push({ text: p.text });
      }
      return out.filter(r => r.image || r.text);
    }
    // A message (twitch-chat.js) -> the shell's chat item (chat.js), or null to leave it out.
    function itemOf(msg, c) {
      const badges = [];
      for (const b of msg.badges || []) { const pic = c.badges && c.badges.get(`${b.setID}/${b.version}`); if (pic && pic.image) badges.push({ image: pic.image }); }
      const it = { id: msg.id || `x${Math.random()}`, userId: msg.user ? msg.user.id : '', author: msg.user ? msg.user.name : '', avatar: false,
        nameColor: msg.user ? nameColor(msg.user) : null, badges, runs: runsOf(msg, c), offset: msg.offset };
      if (msg.kind === 'event') {
        const type = msg.type, system = msg.system || '';
        const words = it.runs.length ? [{ text: system }, { text: '   ' }, ...it.runs] : [{ text: system }];
        if (SUBS.has(type)) return { ...it, kind: 'card', runs: words, card: { color: PURPLE, onColor: ON, title: tr('tw.chat.sub') } };
        if (type === 'raid') return { ...it, kind: 'card', runs: words, card: { color: PURPLE, onColor: ON, title: tr('tw.chat.raid') } };
        if (type === 'announcement') return { ...it, kind: 'card', card: { color: ANNOUNCE[(msg.params || {}).color] || PURPLE, onColor: ON, title: tr('tw.chat.announcement') } };
        if (type === 'viewermilestone') return { ...it, kind: 'card', runs: words, card: { color: '#00A3A3', onColor: ON, title: tr('tw.chat.milestone') } };
        return system ? { id: it.id, kind: 'notice', runs: [{ text: system }] } : null;
      }
      if (msg.highlighted) return { ...it, kind: 'card', card: { color: PURPLE, onColor: ON, title: tr('tw.chat.highlighted') } };
      const context = msg.reply ? { label: tr('tw.chat.replyingTo', { name: msg.reply.name || msg.reply.login, text: msg.reply.body || '' }) }
        : msg.first ? { label: tr('tw.chat.firstMessage') } : null;
      return { ...it, kind: 'text', context };
    }
    const noticeItem = text => ({ id: `n${Math.random()}`, kind: 'notice', runs: [{ text }] });

    // Add items at the end (dropping the oldest past the limit), and keep them by user (for
    // a timeout or ban).
    function add(c, items) {
      let added = 0;
      for (const it of items) {
        if (!it || c.ids.has(it.id)) continue;
        c.ids.add(it.id); c.items.push(it); added++;
        if (it.userId) { const list = c.byUser.get(it.userId) || []; list.push(it); c.byUser.set(it.userId, list); }
      }
      const max = follow ? MAX_ITEMS : MAX_PAUSED;
      if (c.items.length > max) {
        for (const it of c.items.slice(0, c.items.length - max)) {
          c.ids.delete(it.id);
          const list = it.userId && c.byUser.get(it.userId);
          if (list) { const i = list.indexOf(it); if (i >= 0) list.splice(i, 1); if (!list.length) c.byUser.delete(it.userId); }
        }
        c.items = c.items.slice(-max);
      }
      if (!follow) unseen += added;
      if (added) c.version++;
    }
    // A message changed in place (deleted, timed out): new runs, so the style lays it out again.
    function replaceRuns(it, text) {
      if (it.deleted) return;
      it.deleted = true; it.runs = [{ text }]; it.badges = []; it.context = null;
      if (it.kind === 'card') { it.kind = 'text'; delete it.card; }
    }

    // ---------------------------------------------------------- live
    function startLive(key, info) {
      const c = chat = { key, mode: 'live', login: info.login, channelId: info.channelId, items: [], ids: new Set(), byUser: new Map(), banner: null,
        status: 'loading', version: 0, conn: null, ready: false, waiting: [], badges: null, cheers: null, blocked: new Set(), stop: () => {} };
      follow = true; frozen = null; unseen = 0; scroll = 0;
      const ready = () => {
        if (chat !== c || c.ready) return;
        c.ready = true; c.status = 'live';
        add(c, c.waiting.map(m => itemOf(m, c))); c.waiting = [];
      };
      // What the messages need first (badges, cheers, blocked users), then the history.
      Promise.all([
        C().badges(c.login).then(b => { c.badges = b; }, () => {}),
        C().cheermotes(c.login).then(x => { c.cheers = x; }, () => {}),
        C().blocked().then(ids => { c.blocked = new Set(ids); }, () => {}),
      ]).then(() => C().history(c.login).catch(() => [])).then(list => {
        if (chat !== c) return;
        list = list.filter(m => !c.blocked.has(m.user.id));
        if (!c.ready) {                                  // (before the live ones held so far)
          const seen = new Set(c.waiting.map(m => m.id));
          c.waiting = [...list.filter(m => !seen.has(m.id)), ...c.waiting];
          ready();
          return;
        }
        // (arrived after the chat started showing: in front of what's there)
        const old = list.filter(m => !c.ids.has(m.id)).map(m => itemOf(m, c)).filter(Boolean);
        if (!old.length) return;
        const keep = c.items;
        c.items = []; c.ids = new Set(); c.byUser = new Map();
        const saved = unseen;
        add(c, [...old, ...keep]);
        unseen = saved;
      });
      D().sleep(READY_MS).then(ready);                    // (whatever has loaded by then)
      c.conn = C().connect({ onMessage: m => onLive(c, m), onStatus: s => { if (chat === c && s === 'joined' && c.status === 'error') c.status = 'live'; } });
      c.conn.join(c.login);
      loadPinned(c);
      if (c.channelId) c.stop = D().listen(`pinned-chat-updates-v1.${c.channelId}`, () => loadPinned(c));
    }
    function loadPinned(c) {
      if (!c.channelId) return;
      C().pinned(c.channelId).then(p => {
        if (chat !== c) return;
        c.banner = p ? { id: p.id, endsAt: p.endsAt, header: p.by ? tr('tw.chat.pinnedBy', { name: p.by }) : tr('tw.chat.pinned'), item: { ...itemOf(p.message, c), id: `pin:${p.id}` } } : null;
        c.version++;
      }, err => ns.log.warn('[streamxr] Twitch pinned message unavailable:', err && err.message || err));
    }
    // One live message from the socket.
    function onLive(c, m) {
      if (chat !== c) return;
      if (m.kind === 'message' || m.kind === 'event') {
        if (m.user && c.blocked.has(m.user.id)) return;
        if (!c.ready) { c.waiting.push(m); return; }
        add(c, [itemOf(m, c)]);
      } else if (m.kind === 'delete') {
        const it = c.items.find(x => x.id === m.id);
        if (it) { replaceRuns(it, tr('tw.chat.deleted')); c.version++; }
      } else if (m.kind === 'clear') {
        if (!m.userId) { add(c, [noticeItem(tr('tw.chat.cleared'))]); return; }
        for (const it of c.byUser.get(m.userId) || []) replaceRuns(it, m.duration ? tr('tw.chat.timedOut') : tr('tw.chat.banned'));
        c.version++;
      } else if (m.kind === 'notice' && m.text) add(c, [noticeItem(m.text)]);
    }

    // ---------------------------------------------------------- replay
    function startReplay(key, info) {
      chat = { key, mode: 'replay', videoId: info.videoId, login: info.login, channelId: info.channelId, items: [], ids: new Set(), byUser: new Map(), banner: null,
        status: 'loading', version: 0, badges: null, cheers: null, queue: [], fetchedTo: -1, more: true, busy: false, due: 0, lastT: null, needSeek: true };
      follow = true; frozen = null; unseen = 0; scroll = 0;
      const c = chat;
      if (c.login) C().badges(c.login).then(b => { c.badges = b; }, () => {});
    }
    // Every frame: a seek starts it again; what the video has reached shows; more is fetched
    // while little waits ahead.
    function tickReplay(c, t) {
      if (c.lastT != null && (t < c.lastT - SEEK_BACK_S || t > c.lastT + SEEK_AHEAD_S)) {
        c.items = []; c.ids = new Set(); c.byUser = new Map(); c.queue = []; c.fetchedTo = -1; c.more = true; c.needSeek = true; c.version++;
        resume();
      }
      c.lastT = t;
      let due = 0;
      while (due < c.queue.length && c.queue[due].offset <= t) due++;
      if (due) add(c, c.queue.splice(0, due).map(m => itemOf(m, c)).filter(Boolean));
      const now = performance.now();
      if (!c.busy && now >= c.due && (c.needSeek || (c.more && c.fetchedTo - t < REPLAY_AHEAD_S))) fetchReplay(c, t);
    }
    // The next batch: from the video's place after a seek (Twitch's batch starts a little
    // before it), else from just after the last one held (batches overlap: ids dropped).
    function fetchReplay(c, t) {
      const seek = c.needSeek, from = seek ? t : c.fetchedTo + 1;
      c.busy = true;
      C().replay(c.videoId, from).then(r => {
        if (chat !== c) return;
        if (seek) { c.queue = []; c.needSeek = false; }
        const held = new Set([...c.ids, ...c.queue.map(m => m.id)]);
        const fresh = r.messages.filter(m => !held.has(m.id)).sort((a, b) => a.offset - b.offset);
        c.queue.push(...fresh);
        const last = r.messages.length ? Math.max(...r.messages.map(m => m.offset)) : from;
        c.fetchedTo = Math.max(c.fetchedTo, last);
        c.more = r.more && fresh.length > 0;
        c.status = 'live';
        c.due = performance.now() + (fresh.length ? 0 : 3000);
      }, err => {
        if (chat !== c) return;
        ns.log.warn('[streamxr] Twitch chat replay unavailable:', err && err.message || err);
        if (!c.items.length) c.status = 'error';
        c.due = performance.now() + RETRY_MS;
      }).then(() => { c.busy = false; });
    }

    // ---------------------------------------------------------- every frame
    function stop() { if (chat) { if (chat.conn) chat.conn.close(); if (chat.stop) chat.stop(); } chat = null; }
    const keyOf = info => (info.mode === 'live' ? `live:${info.login}` : `replay:${info.videoId}`);
    // While the panel is open, follow the chat of what's playing (starting it again for
    // another channel or video, or when reopened after a while).
    function tick(frame) {
      const info = frame.st.chat;
      if (!host.isOpen()) { if (chat && frame.now - lastOpen > RESTART_MS) stop(); return; }
      lastOpen = frame.now;
      if (!info) { stop(); return; }
      const key = keyOf(info);
      if (!chat || chat.key !== key) { stop(); if (info.mode === 'live') startLive(key, info); else startReplay(key, info); }
      if (chat.mode === 'replay') tickReplay(chat, info.position || 0);
      else if (chat.banner && chat.banner.endsAt && chat.banner.endsAt < Date.now()) { chat.banner = null; chat.version++; }
    }

    // The raid this channel is making, as a card at the end of the list (its countdown in
    // the header, the time left as the bar).
    function raidItem(st) {
      const r = st.raid;
      if (!r || !chat || chat.mode !== 'live') return null;
      const left = Math.max(0, Math.ceil((r.endsAt - Date.now()) / 1000)), total = Math.max(1, (r.endsAt - (r.startedAt || r.endsAt - 90000)) / 1000);
      return { id: 'raid', kind: 'card', author: chat.login, avatar: false, runs: [], rev: left,
        card: { color: PURPLE, onColor: ON, title: tr('tw.chat.raiding', { name: r.name }), header: clock(left), progress: left / total } };
    }

    function model(frame) {
      const info = frame.st.chat, replay = info && info.mode === 'replay';
      const tabs = [{ id: 'chat', label: replay ? tr('tw.chat.replayTab') : tr('tw.panel.chat') }];
      let content;
      if (!info) content = { kind: 'message', text: tr('tw.chat.none') };
      else if (!chat || (chat.status === 'loading' && !chat.items.length)) content = { kind: 'message', text: tr('tw.loading'), spinner: true };
      else if (chat.status === 'error' && !chat.items.length) content = { kind: 'message', text: tr('tw.chat.error') };
      else {
        let items = follow ? chat.items : (frozen || chat.items);
        // (a replay: each message's time in the video as a "jump here" button, while pointed at)
        if (replay && !info.clip) items = items.map(it => (it.offset != null && it.kind !== 'notice' ? withJump(it) : it));
        const raid = raidItem(frame.st);
        if (raid) items = [...items, raid];
        content = { kind: 'chat', banner: chat.banner, items, follow, reactions: [], support: false, input: null, xp: null, fans: null,
          labels: { newest: unseen ? tr('tw.chat.newestCount', { n: unseen }) : tr('tw.chat.newest'), empty: replay ? tr('tw.chat.replayEmpty') : tr('tw.chat.empty'),
            send: tr('tw.chat.send'), support: '' } };
      }
      const m = { tabs, tab: 'chat', content, scroll, now: frame.now / 1000 };
      const loading = !chat || chat.status === 'loading';
      const raid = frame.st.raid ? Math.ceil((frame.st.raid.endsAt - Date.now()) / 1000) : '';
      const key = [tabs[0].label, chat ? `${chat.key}:${chat.status}:${follow ? chat.version : 'paused'}` : '', follow, unseen, Math.round(scroll),
        chat && chat.banner ? `${chat.banner.id}:${chat.version}` : '', raid, loading ? Math.floor(frame.now / 33) : '', ns.i18n.version()].join('#');
      return { model: m, key };
    }
    // A replay item with its "jump here" action (made once per item and kept: the style keeps
    // each item's layout by its object).
    const jumpCache = new WeakMap();
    function withJump(it) {
      let j = jumpCache.get(it);
      if (!j || j.runs !== it.runs) { j = { ...it, actions: [{ id: 'jump', label: clock(it.offset) }] }; jumpCache.set(it, j); }
      return j;
    }

    // After a draw: keep the scroll where the style put it; at the end again, follow again.
    function afterDraw() {
      scroll = host.style.shownScroll();
      if (!follow && scroll >= host.style.maxScroll() - 2 && frozen) resume();
    }
    function resume() { follow = true; frozen = null; unseen = 0; if (chat && chat.items.length > MAX_ITEMS) chat.items = chat.items.slice(-MAX_ITEMS); }

    function event(ev) {
      if (ev.type === 'newest') resume();
      else if (ev.type === 'jump') {                     // a replay message's time: the video jumps there
        const it = chat && chat.items.find(x => x.id === ev.value);
        if (it && it.offset != null && host.actions.seekVod) host.actions.seekVod(it.offset);
      } else if (ev.type === 'scroll') {
        const max = host.style.maxScroll();
        scroll = Math.max(0, Math.min(max, ev.value));
        if (follow && scroll < max - 4) { follow = false; frozen = chat ? chat.items.slice() : null; unseen = 0; }   // scrolled back: pause
      }
    }

    return { model, event, tick, afterDraw };
  }

  ns.twVr = ns.twVr || {};
  ns.twVr.chatPanel = { create };
})(globalThis.__streamxr = globalThis.__streamxr || {});
