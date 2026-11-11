// Shared plumbing for reading Twitch (docs/twitch.md, "The big picture"): Twitch's GraphQL
// API (the one its pages use) with StreamXR's own query text, the page's saved queries for
// the few fields that refuse that, what the page itself fetched (lists that only Twitch's
// page can load further), its live-update client (polls, raids, viewer counts …), and small
// helpers. No page clicking here: that's twitch-page.js. Never makes, copies or reuses
// Twitch's integrity token (a write that needs it goes through Twitch's own button).
(function (ns) {
  'use strict';

  const GQL = 'https://gql.twitch.tv/gql';

  // ---------------------------------------------------------------- small helpers
  // dig(obj, 'a', 'b', 0, 'c') -> obj.a.b[0].c, or undefined if any step is missing.
  function dig(o, ...path) {
    for (const k of path) { if (o == null) return undefined; o = o[k]; }
    return o;
  }
  // Re-read at most every `ms` (panels ask every frame); reset() forces a fresh read. If
  // `fn` throws, the value becomes `fallback` until the next read.
  function cached(fn, ms, fallback) {
    let at = -Infinity, val;
    const get = () => {
      const now = performance.now();
      if (now - at > ms) { try { val = fn(); } catch (_) { val = fallback; } at = now; }
      return val;
    };
    get.reset = () => { at = -Infinity; };
    return get;
  }
  // await sleep(ms) on the shell's frame clock (the page's own timers can be held back in VR).
  const sleep = ms => (ns.frameClock ? ns.frameClock.sleep(ms) : new Promise(r => setTimeout(r, ms)));

  // ---------------------------------------------------------------- identity
  // Twitch's public web client id, the same for every visitor (read from the page, never
  // written into StreamXR), and the signed-in user's token (the auth-token cookie; never
  // logged or stored).
  const clientId = () => window.clientId || '';
  function token() {
    const m = /(?:^|;\s*)auth-token=([^;]+)/.exec(document.cookie);
    return m ? decodeURIComponent(m[1]) : '';
  }
  const signedIn = () => !!token();

  // ---------------------------------------------------------------- GraphQL
  // A GraphQL error answer (its messages joined; .errors: the list; .data: what came back).
  class GqlError extends Error {
    constructor(errors, data) { super((errors || []).map(e => e.message).join('; ') || 'GraphQL error'); this.errors = errors || []; this.data = data; }
  }
  const integrityFailed = err => !!(err && err.errors && err.errors.some(e => (e.extensions && e.extensions.code) === 'IntegrityCheckFailed' || /integrity/i.test(e.message || '')));

  // POST one request body (a query or a saved query) and return its `data`. opts.auth: send
  // the sign-in token when signed in (default true); opts.partial: return { data, errors }
  // instead of throwing when some fields failed.
  async function post(body, opts = {}) {
    const headers = { 'Client-Id': clientId() };
    const t = opts.auth === false ? '' : token();
    if (t) headers.Authorization = `OAuth ${t}`;
    const res = await fetch(GQL, { method: 'POST', headers, body: JSON.stringify(body) });
    if (!res.ok) throw new Error(`gql.twitch.tv answered ${res.status}`);
    const j = await res.json();
    if (opts.partial) return { data: j.data || null, errors: j.errors || [] };
    if (j.errors && j.errors.length) throw new GqlError(j.errors, j.data);
    return j.data;
  }
  // StreamXR's own query text, e.g. gql('query($l: String!) { user(login: $l) { id } }', { l }).
  // (Twitch allows at most 15 aliased fields at the top of one query.)
  const gql = (query, variables, opts) => post({ query, variables: variables || {} }, opts);

  // ---------------------------------------------------------------- saved queries
  // Some signed-in fields (the Following lists) answer "service error" to StreamXR's own
  // query text but work as the page's saved query, sent by operation name and a hash of its
  // text. The hashes change when Twitch rebuilds its site: these are the ones last seen, and
  // the page's own requests keep them current (watchPage below).
  const HASHES = {
    FollowingLive_CurrentUser: 'bbfa83064e90280dce3eaa9de3a18eb6647505546336313241afdf569b6b34b6',
    FollowedVideos_CurrentUser: '92c518da70f43f9e21335c791aa0913688d4a9aa972cb58fe215b16571d37427',
    FollowingGames_CurrentUser: 'f3c5d45175d623ed3d5ff4ca4c7de379ea6a1a4852236087dc1b81b7dbfd3114',
    FollowedIndex_FollowCount: '8945379bb5b05b905ba4e3669d02b863a3089fae81befc9f2a82dbd45ae6efc5',
    FollowedStreamsContinueWatching: 'f072a74b5a454d1971b4650adfdfb5d42b69d31af7fac58f64b5a09494f7ad53',
    FollowingPage_RecommendedChannels: '52b8fc1d4817c33194a08308830740a3a1c46cc34a0c7d63146a2db2f13a5df5',
    ChannelFollows: 'eecf815273d3d949e5cf0085cc5084cd8a1b5b7b6f7990cf43cb0beadf546907',
  };
  // Run the page's saved query `name` with `variables`; a stale hash throws (the page's next
  // request of it teaches the new one).
  function saved(name, variables, opts) {
    const hash = HASHES[name];
    if (!hash) return Promise.reject(new Error(`no hash known for ${name}`));
    return post({ operationName: name, variables: variables || {}, extensions: { persistedQuery: { version: 1, sha256Hash: hash } } }, opts);
  }

  // ---------------------------------------------------------------- what the page fetched
  // Watches the page's own GraphQL requests (a pass-through around fetch: the request and
  // its answer reach the page unchanged): learns current hashes for HASHES, and keeps the
  // last few answers per operation, for lists that only Twitch's page can load further
  // (docs/twitch.md, "load more"). Started once; safe to call again.
  const answers = new Map();                 // operationName -> [{ at, variables, data }] (newest last)
  const listeners = new Set();               // fn(name, variables, data) for each answer
  const KEEP = 6;
  let watching = false;
  function watchPage() {
    if (watching || typeof window.fetch !== 'function') return;
    watching = true;
    const pageFetch = window.fetch;
    window.fetch = function (input, init) {
      const p = pageFetch.apply(this, arguments);
      try {
        const url = typeof input === 'string' ? input : input && input.url;
        if (url && url.startsWith(GQL) && init && typeof init.body === 'string') {
          const body = JSON.parse(init.body), ops = Array.isArray(body) ? body : [body];
          if (ops.some(o => o && o.operationName)) p.then(res => res.clone().json()).then(j => note(ops, j)).catch(() => {});
        }
      } catch (_) { /* never in the page's way */ }
      return p;
    };
  }
  function note(ops, json) {
    const results = Array.isArray(json) ? json : [json];
    ops.forEach((op, i) => {
      if (!op || !op.operationName) return;
      const hash = dig(op, 'extensions', 'persistedQuery', 'sha256Hash');
      if (hash && HASHES[op.operationName] !== undefined) HASHES[op.operationName] = hash;
      const data = results[i] && results[i].data;
      if (!data) return;
      const list = answers.get(op.operationName) || [];
      list.push({ at: performance.now(), variables: op.variables || {}, data });
      if (list.length > KEEP) list.shift();
      answers.set(op.operationName, list);
      for (const fn of listeners) { try { fn(op.operationName, op.variables || {}, data); } catch (_) { /* a listener's own problem */ } }
    });
  }
  // The page's answers to operation `name` (oldest first), and a way to hear new ones.
  const pageAnswers = name => (answers.get(name) || []).slice();
  function onPageAnswer(fn) { listeners.add(fn); return () => listeners.delete(fn); }

  // ---------------------------------------------------------------- live updates
  // Twitch's live-update topics through the page's own client (window.__twitch_pubsub_client):
  // listen('polls.<channelId>', msg => …) calls back with each message parsed ({ type, data });
  // auth: true for the signed-in user's own topics. Returns stop(). Messages longer than the
  // client hands over arrive as text (parse fails): fn gets { type: null, raw }.
  function listen(topic, fn, opts = {}) {
    const client = window.__twitch_pubsub_client;
    if (!client || typeof client.listen !== 'function') return () => {};
    const handle = client.listen(opts.auth ? { topic, auth: token() } : { topic }, text => {
      let msg;
      try { msg = typeof text === 'string' ? JSON.parse(text) : text; if (typeof msg === 'string') msg = JSON.parse(msg); }
      catch (_) { msg = { type: null, raw: text }; }
      try { fn(msg); } catch (err) { ns.log.warn('[streamxr] Twitch live update handler failed:', err); }
    });
    return () => { try { handle && handle(); } catch (_) { /* already gone */ } };
  }

  // ---------------------------------------------------------------- pictures and words
  // A box-art / preview template ('…-{width}x{height}.jpg') or a sized URL at w x h.
  const sized = (url, w, h) => String(url || '').replace(/\{width\}/g, w).replace(/\{height\}/g, h).replace(/-\d+x\d+(\.\w+)(\?|$)/, `-${w}x${h}$1$2`);
  // A live stream's preview picture (updates every few minutes on Twitch's side).
  const previewOf = (login, w = 440, h = 248) => `https://static-cdn.jtvnw.net/previews-ttv/live_user_${String(login).toLowerCase()}-${w}x${h}.jpg`;
  // An emote's picture: scale 1 / 2 / 3; animated: its GIF (else the still one).
  const emoteUrl = (id, scale = 2, animated = false) => `https://static-cdn.jtvnw.net/emoticons/v2/${id}/${animated ? 'default' : 'static'}/dark/${scale}.0`;

  ns.twitchData = {
    dig, cached, sleep, clientId, token, signedIn,
    gql, saved, GqlError, integrityFailed, HASHES,
    watchPage, pageAnswers, onPageAnswer, listen,
    sized, previewOf, emoteUrl,
  };
  // From the start, so the page's answers are there when a list needs more (Twitch's GraphQL
  // client calls window.fetch each time, so wrapping it after the page's scripts still sees
  // its requests: checked 2026-11-10).
  watchPage();
})(globalThis.__streamxr = globalThis.__streamxr || {});
