// Twitch's "Chat" panel (Info style, 'chat' content), in the right zone, staying up while the
// rest of the panels fade (`stays`).
//   Writing (live, signed in): the field under the list (a tap brings up the VR keyboard;
//   Enter or Send posts), the 😀 button opening the keyboard on your emotes (the channel's
//   first; an emote goes in as its word and shows as its picture), Reply on a pointed-at
//   message ("Replying to @name" over the field, with an x), "/me" as an action (other "/"
//   commands are Twitch page features: refused), and the "!" button: the channel's chat
//   commands (from the title, the ones chat uses and a bot answered, the About panels), one
//   tap sending it (or putting it in the field when people write more after it). Twitch
//   doesn't send your own message back, so it's added to the list from what you sent. Signed
//   out, a line says to sign in on Twitch. Leave Raid on the raid card presses Twitch's own.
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
  // A name's own color ('#rrggbb'): the user's, else Twitch's default for them.
  const rawColor = user => (/^#[0-9a-f]{6}$/i.test(user.color || '') ? user.color.toUpperCase() : DEFAULT_COLORS[hashOf(user.login || user.name) % DEFAULT_COLORS.length]);
  // A name's color, lightened toward white until it reads on the dark panel (as Twitch's
  // "Readable colors" does): '#rrggbb'.
  function nameColor(user) {
    const hex = rawColor(user);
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
    // The message being written (live, signed in): the draft, whether the keys come here, a
    // send under way, why the last one failed, and the message it replies to ({ id, name }).
    let draft = '', typing = false, sending = false, sendError = '', replyTo = null;

    // ---------------------------------------------------------- messages -> items
    // A message's words, emotes, GIFs and cheers as the chat style's runs.
    function runsOf(msg, c) {
      const out = [];
      for (const p of C().pieces(msg)) {
        if (p.emote) out.push({ image: D().emoteUrl(p.emote, 2), label: p.label });
        else if (p.gif) out.push({ image: String(p.gif).replace(/giphy\.gif(\?|$)/, 'giphy_s.gif$1'), label: p.label, gif: true });   // (a still picture of it)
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
      // (also kept for the chat settings: the name's own color, the filter's kinds, who it
      // replies to, who wrote it, when: present())
      const it = { id: msg.id || `x${Math.random()}`, userId: msg.user ? msg.user.id : '', author: msg.user ? msg.user.name : '', avatar: false,
        nameColor: msg.user ? nameColor(msg.user) : null, rawColor: msg.user ? rawColor(msg.user) : null, badges, runs: runsOf(msg, c), offset: msg.offset,
        flags: msg.flags || [], replyLogin: msg.reply ? String(msg.reply.login || '').toLowerCase() : '', login: msg.user ? String(msg.user.login || '').toLowerCase() : '',
        time: msg.time || 0 };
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
      return { ...it, kind: 'text', context, isReply: !!msg.reply };
    }

    // ---------------------------------------------------------- the viewer's chat settings
    // An item as the viewer's chat settings show it (st.chatSettings: Twitch's own, plus
    // readable name colors): left out when Twitch's chat filter is on and the message carries
    // one of the kinds chosen (its flags); with Replies at Minimum, the "Replying to" line only
    // on replies to you and yours; the time first (a grey pill) with Timestamps on; the name's
    // own color with readable colors off; a GIF as its words with GIFs off. Made once per item
    // and settings (the style keeps each item's layout by its object). -> item | null.
    const presented = new WeakMap();
    function present(it, s) {
      if (!s || !it || it.kind === 'notice') return it;
      const me = chat && chat.me ? String(chat.me.name || '').toLowerCase() : '';
      if (s.filter && (it.flags || []).some(k => s.filterKinds[k])) return null;
      const sig = `${s.replies}|${s.timestamps}|${s.readable}|${s.gifs}|${me}`;
      const hit = presented.get(it);
      if (hit && hit.sig === sig) return hit.out;
      let out = it;
      const change = fields => { out = out === it ? { ...it, ...fields } : Object.assign(out, fields); };
      if (s.replies === 'minimum' && it.isReply && it.replyLogin !== me && it.login !== me) change({ context: null });
      if (s.timestamps && it.time) {
        let t = '';
        try { t = new Date(it.time).toLocaleTimeString(ns.i18n.current(), { hour: 'numeric', minute: '2-digit' }); } catch (_) { /* no time */ }
        if (t) change({ rank: { title: t, bg: 'rgba(0,0,0,0)', fg: '#ADADB8' } });
      }
      if (!s.readable && it.rawColor) change({ nameColor: it.rawColor });
      if (!s.gifs && (it.runs || []).some(r => r.gif)) change({ runs: it.runs.map(r => (r.gif ? { text: r.label } : r)) });
      presented.set(it, { sig, out });
      return out;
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
        status: 'loading', version: 0, conn: null, ready: false, waiting: [], badges: null, cheers: null, blocked: new Set(), stop: () => {},
        me: null, emotes: [], emoteIds: new Map(), commands: new Map(), cmdIds: new Map(),
        room: {}, followedAt: undefined, wasFollowing: null };
      follow = true; frozen = null; unseen = 0; scroll = 0;
      stopTyping(); draft = ''; sendError = ''; replyTo = null; lastSent = 0;   // (another chat: a new message)
      // The emotes you can send here (signed in), the channel's own first: the keyboard's emote
      // pages, and how typed tokens become pictures.
      if (D().signedIn() && c.channelId) C().emoteSets(c.channelId).then(sets => {
        if (chat !== c) return;
        const own = s => (s.owner && s.owner.toLowerCase() === c.login ? 0 : s.owner ? 1 : 2);
        for (const s of sets.slice().sort((a, b) => own(a) - own(b))) {
          for (const e of s.emotes) if (!c.emoteIds.has(e.token)) { c.emoteIds.set(e.token, e.id); c.emotes.push(e); }
        }
      }, err => ns.log.warn('[streamxr] Twitch emotes unavailable:', err && err.message || err));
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
        for (const m of list) noteCommand(c, m);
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
      if (m.kind === 'self') { c.me = { name: m.name, color: m.color, badges: m.badges }; return; }   // (you, as Twitch shows you here)
      if (m.kind === 'message') noteCommand(c, m);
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
      } else if (m.kind === 'room') {                    // the chat's rules (sent on joining, and when a mode changes)
        for (const k of ['followersOnly', 'slow', 'subsOnly', 'emoteOnly']) if (m[k] !== undefined) c.room[k] = m[k];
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

    // ---------------------------------------------------------- the channel's ! commands
    // Chat bots answer "!words" (each channel its own; Twitch has no list). Counted from what
    // chat sends (the history and every message since): how often each was used, how often
    // with more text after it, and which bot answered it (a reply to it from an account with
    // a bot badge or a known bot's name). commands: word -> { uses, withText, bot }.
    const BOTS = /^(nightbot|streamelements|fossabot|moobot|wizebot|sery_bot|botrixoficial|streamlabs|soundalerts|kofistreambot)$/i;
    const MAX_COMMANDS = 12;
    function noteCommand(c, m) {
      const mt = /^(![a-z0-9_]{2,30})(\s+\S)?/i.exec(m.text || '');
      if (mt) {
        const word = mt[1].toLowerCase(), cmd = c.commands.get(word) || { uses: 0, withText: 0, bot: '' };
        cmd.uses++; if (mt[2]) cmd.withText++;
        c.commands.set(word, cmd);
        if (m.id) { c.cmdIds.set(m.id, word); if (c.cmdIds.size > 400) c.cmdIds.delete(c.cmdIds.keys().next().value); }
      }
      const answered = m.reply && c.cmdIds.get(m.reply.id);
      if (answered && ((m.badges || []).some(b => b.setID === 'bot-badge') || BOTS.test(m.user.login))) c.commands.get(answered).bot = m.user.name;
    }
    // The Commands menu: "!words" from the stream title, the ones chat uses (bot-answered
    // first, then by use), and the ones in the channel's About panels; each with where it came
    // from on its second line.
    function commandsList(st) {
      const out = new Map();
      const put = (word, line, rank) => { word = word.toLowerCase(); if (!out.has(word) || out.get(word).rank > rank) out.set(word, { word, line, rank }); };
      const words = text => (String(text || '').match(/(^|\s)(![a-z0-9_]{2,30})/gi) || []).map(w => w.trim());
      for (const w of words(st.title)) put(w, tr('tw.chat.cmdTitle'), 0);
      const used = [...chat.commands].sort((a, b) => (!!b[1].bot - !!a[1].bot) || b[1].uses - a[1].uses);
      for (const [w, x] of used) put(w, x.bot ? tr('tw.chat.cmdBot', { name: x.bot }) : tr('tw.chat.cmdUsed', { n: x.uses }), x.bot ? 1 : 2);
      const ch = st.details && st.details.channel;
      for (const p of (ch && ch.panels) || []) for (const w of words(`${p.title} ${p.text}`)) put(w, tr('tw.chat.cmdAbout'), 3);
      return [...out.values()].sort((a, b) => a.rank - b.rank).slice(0, MAX_COMMANDS);
    }
    // A command picked from the menu: sent at once, or, when people mostly write more after
    // it (e.g. "!songrequest <song>"), put in the field with the keyboard up.
    function pickCommand(word) {
      const x = chat && chat.commands.get(word);
      if (x && x.withText * 2 > x.uses) { draft = `${word} `; sendError = ''; startTyping('letters'); return; }
      sendText(word);
    }

    // ---------------------------------------------------------- writing a message
    const MAX_LENGTH = 500;                              // Twitch's limit, in characters
    let blocked = false;                                 // (the chat's rules keep you from chatting now: rules())
    const canType = () => !!(chat && chat.mode === 'live' && chat.conn && D().signedIn() && !blocked);
    // The draft as the field shows it: your emotes' words as their pictures.
    function draftRuns() {
      const ids = chat ? chat.emoteIds : new Map();
      return draft.split(/(\s+)/).filter(Boolean).map(w => (ids.has(w) ? { image: D().emoteUrl(ids.get(w), 2), label: w } : { text: w }));
    }
    // The chat's rules for you now (Twitch's room state: followers-only, subscribers-only,
    // emote-only, slow mode): { block (why you can't chat, and how to: shown instead of the
    // field), hints: [the rules that let you chat, for a line over the field], wait (s: slow
    // mode's time left before your next message) }. Moderators, VIPs and the broadcaster
    // (their badges here) aren't held by them. Following comes from Twitch's Follow button
    // (st.following); a followers-only chat that asks for a follow of some minutes counts from
    // when you followed (asked once, or now when you just followed).
    let lastSent = 0;                                    // (ms: your last message here, for slow mode)
    function rules(st) {
      const r = rulesNow(st);
      if (r.block) return r;
      const room = chat.room, exempt = r.exempt, hints = [];
      if (!exempt && room.followersOnly != null && room.followersOnly >= 0) hints.push(tr('tw.chat.followersOnlyHint'));
      if (room.emoteOnly) hints.push(tr('tw.chat.emoteOnly'));
      let wait = 0;
      if (!exempt && room.slow > 0) {
        wait = Math.max(0, Math.ceil((lastSent + room.slow * 1000 - Date.now()) / 1000));
        hints.push(wait ? tr('tw.chat.slowWait', { time: clock(wait) }) : tr('tw.chat.slow', { n: room.slow }));
      }
      return { hints, wait };
    }
    function rulesNow(st) {
      const c = chat, room = c.room, mine = new Set(((c.me && c.me.badges) || []).map(b => b.setID));
      const exempt = mine.has('broadcaster') || mine.has('moderator') || mine.has('vip');
      const following = st.following;
      if (following === true && c.wasFollowing === false) c.followedAt = Date.now();   // (just followed)
      if (following === false) c.followedAt = undefined;
      if (following != null) c.wasFollowing = following;
      if (!exempt && room.subsOnly && !mine.has('subscriber') && !mine.has('founder')) return { block: tr('tw.chat.subsOnly') };
      if (!exempt && room.followersOnly != null && room.followersOnly >= 0) {
        const mins = room.followersOnly;
        if (following === false) return { block: mins > 0 ? tr('tw.chat.followersOnlyMin', { n: mins }) : tr('tw.chat.followersOnly') };
        if (following && mins > 0) {
          if (c.followedAt === undefined) {
            c.followedAt = null;                         // (asking)
            ns.twitchPage.followedAt(c.login).then(t => { if (chat === c && c.followedAt === null) c.followedAt = t || 0; }, () => { if (chat === c) c.followedAt = 0; });
          }
          const left = c.followedAt ? c.followedAt + mins * 60000 - Date.now() : 0;
          if (left > 0) return { block: tr('tw.chat.followersWait', { time: clock(left / 1000) }) };
        }
      }
      return { exempt };
    }
    // The field: why you can't chat instead of it, or the field with the chat's rules on a
    // line over it (no x: it only informs; a reply's "Replying to @name" takes the line while
    // replying), Send off while slow mode makes you wait.
    function inputModel(st) {
      if (!chat || chat.mode !== 'live') return null;
      if (!D().signedIn()) return { note: tr('tw.chat.signIn') };
      const r = rules(st || {});
      blocked = !!r.block;
      if (r.block) { stopTyping(); return { note: r.block }; }
      const context = replyTo ? { label: tr('tw.chat.replyingToField', { name: replyTo.name }) }
        : r.hints.length ? { label: r.hints.join('  ·  '), close: false } : null;
      return { runs: draftRuns(), placeholder: tr('tw.chat.placeholder'), focused: typing, canSend: !!draft.trim() && !sending && !r.wait, error: sendError,
        emojiButton: true, buttons: [{ id: 'commands', text: '!' }], context };
    }
    // The keys come to the field; the keyboard's emoji pages start with your emotes here.
    function startTyping(page) {
      if (!canType()) return;
      typing = true;
      host.typeInto(true, { emojis: chat.emotes.map(e => ({ text: e.token, image: D().emoteUrl(e.id, 2), label: e.token })), page });
    }
    function stopTyping() { if (typing) { typing = false; host.typeInto(false); } }
    // A key: a character, or one of your emotes (its word, with a space either side); Backspace
    // takes off the last character, or the whole emote word at the end; Enter sends; Escape stops.
    function key(v) {
      if (v === 'Escape') { stopTyping(); return; }
      if (v === 'Enter') { sendDraft(); return; }
      sendError = '';
      if (v === 'Backspace') {
        const mt = /(\S+)\s?$/.exec(draft);
        if (mt && chat && chat.emoteIds.has(mt[1])) draft = draft.slice(0, mt.index).replace(/\s$/, '');
        else draft = Array.from(draft).slice(0, -1).join('');
        return;
      }
      let add = v;
      if (chat && v.length > 1 && chat.emoteIds.has(v)) add = `${draft && !/\s$/.test(draft) ? ' ' : ''}${v} `;
      if (Array.from(draft + add).length <= MAX_LENGTH) draft += add;
    }
    function sendDraft() {
      if (!draft.trim() || sending) return;
      const text = draft;
      sendText(text, () => { if (draft === text) draft = ''; });
    }
    // Send `text` (as a reply while one is chosen); then your message shows in the list (Twitch
    // doesn't send your own messages back) and the list goes back to the newest. A refusal:
    // a short error in the field (Twitch's reason also arrives in the chat as a notice).
    function sendText(text, done) {
      if (!canType() || sending || rules(lastSt).wait) return;            // (slow mode: not yet)
      const c = chat, reply = replyTo;
      sending = true; sendError = '';
      c.conn.send(text, reply && reply.id).then(res => {
        if (res.ok) {
          if (done) done();
          lastSent = Date.now();
          replyTo = null;
          if (chat === c) { add(c, [itemOf(echo(c, text, res.id, reply), c)]); resume(); }
        } else sendError = res.type === 'command' ? tr('tw.chat.noSlashCommands') : tr('tw.chat.notSent');
      }, err => { ns.log.warn('[streamxr] Twitch chat message not sent:', err && err.message || err); sendError = tr('tw.chat.notSent'); })
        .then(() => { sending = false; });
    }
    // Your own sent message as a message object (your name, color and badges from Twitch's
    // USERSTATE; your emotes found by their words).
    function echo(c, text, id, reply) {
      const me = c.me || {}, action = /^\/me\s+/.exec(text);
      const body = action ? text.slice(action[0].length) : text, chars = Array.from(body), emotes = [];
      let at = 0;
      for (const w of body.split(/(\s+)/)) {
        const n = Array.from(w).length;
        if (c.emoteIds.has(w)) emotes.push({ id: c.emoteIds.get(w), start: at, end: at + n - 1 });
        at += n;
      }
      return { kind: 'message', id: id || `me${Date.now()}`, user: { id: 'me', login: (me.name || '').toLowerCase(), name: me.name || '', color: me.color || '' },
        badges: me.badges || [], text: chars.join(''), action: !!action, emotes, gifs: [], reply: reply ? { id: reply.id, name: reply.name, body: reply.body || '' } : null };
    }

    // ---------------------------------------------------------- every frame
    function stop() { stopTyping(); if (chat) { if (chat.conn) chat.conn.close(); if (chat.stop) chat.stop(); } chat = null; }
    const keyOf = info => (info.mode === 'live' ? `live:${info.login}` : `replay:${info.videoId}`);
    // While the panel is open, follow the chat of what's playing (starting it again for
    // another channel or video, or when reopened after a while).
    function tick(frame) {
      const info = frame.st.chat;
      lastSt = frame.st;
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
        card: { color: PURPLE, onColor: ON, title: tr('tw.chat.raiding', { name: r.name }), header: clock(left), progress: left / total,
          button: { id: 'leaveraid', label: tr('tw.chat.leaveRaid'), enabled: !!r.canLeave } } };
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
        items = items.map(it => present(it, frame.st.chatSettings)).filter(Boolean);   // (the viewer's chat settings)
        // (a replay: each message's time in the video as a "jump here" button, while pointed at)
        if (replay && !info.clip) items = items.map(it => (it.offset != null && it.kind !== 'notice' ? withJump(it) : it));
        // (live, signed in: Reply on a pointed-at message)
        else if (!replay && canType()) items = items.map(it => (it.kind === 'text' && !it.deleted && it.author ? withReply(it) : it));
        const raid = raidItem(frame.st);
        if (raid) items = [...items, raid];
        content = { kind: 'chat', banner: chat.banner, items, follow, reactions: [], support: false, input: inputModel(frame.st), xp: null, fans: null,
          labels: { newest: unseen ? tr('tw.chat.newestCount', { n: unseen }) : tr('tw.chat.newest'), empty: replay ? tr('tw.chat.replayEmpty') : tr('tw.chat.empty'),
            send: tr('tw.chat.send'), support: '' } };
      }
      const m = { tabs, tab: 'chat', content, scroll, now: frame.now / 1000 };
      const loading = !chat || chat.status === 'loading';
      const raid = frame.st.raid ? Math.ceil((frame.st.raid.endsAt - Date.now()) / 1000) : '';
      const key = [tabs[0].label, chat ? `${chat.key}:${chat.status}:${follow ? chat.version : 'paused'}` : '', follow, unseen, Math.round(scroll),
        chat && chat.banner ? `${chat.banner.id}:${chat.version}` : '', raid, frame.st.raid ? frame.st.raid.canLeave : '', loading ? Math.floor(frame.now / 33) : '',
        draft, typing, sending, sendError, replyTo ? replyTo.id : '', D().signedIn(), JSON.stringify(frame.st.chatSettings || null),
        content.input ? `${content.input.note || ''}|${content.input.context ? content.input.context.label : ''}` : '', ns.i18n.version()].join('#');   // (a rule's countdown changes the note or the line over the field)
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
    // A live message with its Reply button (kept the same way).
    const replyCache = new WeakMap();
    function withReply(it) {
      let j = replyCache.get(it);
      if (!j || j.runs !== it.runs) { j = { ...it, actions: [{ id: 'reply', label: tr('tw.chat.reply') }] }; replyCache.set(it, j); }
      return j;
    }

    // After a draw: keep the scroll where the style put it; at the end again, follow again.
    function afterDraw() {
      scroll = host.style.shownScroll();
      if (!follow && scroll >= host.style.maxScroll() - 2 && frozen) resume();
    }
    function resume() { follow = true; frozen = null; unseen = 0; if (chat && chat.items.length > MAX_ITEMS) chat.items = chat.items.slice(-MAX_ITEMS); }

    // The Commands menu (over the field's "!" button), while it's open: the channel's commands.
    let lastSt = {};
    function menu(control) {
      if (control !== 'fieldbtn:commands' || !chat || chat.mode !== 'live') return null;
      const list = commandsList(lastSt);
      return { items: list.map(x => ({ id: x.word, text: `${x.word}\n${x.line}` })), note: list.length ? tr('tw.chat.cmdNote') : tr('tw.chat.noCommands'), width: 460 };
    }

    function event(ev) {
      if (ev.type === 'newest') resume();
      else if (ev.type === 'field') startTyping('letters');
      else if (ev.type === 'emojis') startTyping('emoji');
      else if (ev.type === 'send') sendDraft();
      else if (ev.type === 'key') { if (typing) key(ev.value); }
      else if (ev.type === 'reply') {                    // Reply on a message: the field replies to it
        const it = chat && chat.items.find(x => x.id === ev.value);
        if (it) { replyTo = { id: it.id, name: it.author, body: (it.runs || []).map(r => r.text || r.label || '').join('') }; startTyping('letters'); }
      } else if (ev.type === 'unreply') replyTo = null;
      else if (ev.type === 'fieldbtn' && ev.value === 'commands') host.openMenu('fieldbtn:commands');   // (the keyboard can stay up: the menu rises from this panel)
      else if (ev.type === 'menu' && ev.menu === 'fieldbtn:commands') pickCommand(ev.value);
      else if (ev.type === 'leaveraid') { if (host.actions.leaveRaid) host.actions.leaveRaid(); }
      else if (ev.type === 'jump') {                     // a replay message's time: the video jumps there
        const it = chat && chat.items.find(x => x.id === ev.value);
        if (it && it.offset != null && host.actions.seekVod) host.actions.seekVod(it.offset);
      } else if (ev.type === 'scroll') {
        const max = host.style.maxScroll();
        scroll = Math.max(0, Math.min(max, ev.value));
        if (follow && scroll < max - 4) { follow = false; frozen = chat ? chat.items.slice() : null; unseen = 0; }   // scrolled back: pause
      }
    }

    return { model, event, tick, afterDraw, menu };
  }

  ns.twVr = ns.twVr || {};
  ns.twVr.chatPanel = { create };
})(globalThis.__streamxr = globalThis.__streamxr || {});
