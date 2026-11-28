// Twitch's page around the player: which page this is, moving to another one without a
// reload, and Twitch's own buttons for what only they can do (Follow / Unfollow, the bonus
// chest, Start Watching on a content warning): those send Twitch's integrity token, which
// StreamXR never makes or copies (docs/twitch.md, "Signed in").
(function (ns) {
  'use strict';

  const D = () => ns.twitchData;

  // ---------------------------------------------------------------- which page
  // Paths that aren't channels (their first segment).
  const NOT_CHANNELS = new Set(['directory', 'search', 'videos', 'settings', 'subscriptions', 'inventory', 'drops', 'wallet',
    'downloads', 'jobs', 'p', 'turbo', 'store', 'prime', 'bits', 'subs', 'popout', 'moderator', 'login', 'signup', 'friends', 'u']);
  // What the page shows: { kind, login, videoId, clip, slug, tab, term }. kind: 'home' |
  // 'channel' (a channel's own page: live, offline, or a tab: tab = 'videos' | 'clips' |
  // 'schedule' | 'about') | 'vod' | 'clip' | 'directory' (tab: '' | 'all' | 'gaming' …,
  // following: true for /directory/following…) | 'category' (slug) | 'search' (term) | 'other'.
  function route(path = location.pathname, search = location.search) {
    const parts = path.split('/').filter(Boolean);
    const q = new URLSearchParams(search);
    if (!parts.length) return { kind: 'home' };
    const [a, b, c] = parts;
    if (a === 'videos' && b) return { kind: 'vod', videoId: b, t: q.get('t') || null };
    if (a === 'search') return { kind: 'search', term: q.get('term') || '' };
    if (a === 'directory') {
      if (b === 'category' && c) return { kind: 'category', slug: c, tab: parts[3] || '', sort: q.get('sort') || null };
      if (b === 'following') return { kind: 'directory', following: true, tab: c || '' };
      return { kind: 'directory', tab: b || '' };
    }
    if (NOT_CHANNELS.has(a)) return { kind: 'other' };
    const login = a.toLowerCase();
    if (b === 'clip' && c) return { kind: 'clip', login, clip: c };
    if (b === 'video' && c) return { kind: 'vod', login, videoId: c };
    return { kind: 'channel', login, tab: b || '' };
  }
  // Is the channel page showing its live stream (or offline screen) rather than a tab?
  const onChannelPlayer = () => { const r = route(); return r.kind === 'channel' && !r.tab; };

  // ---------------------------------------------------------------- moving
  // Move the page to `path` the way Twitch's own links do (its app changes page without a
  // reload; the player keeps playing in its mini player when leaving a stream).
  function navigate(path) {
    if (!path) return;
    history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate', { state: {} }));
  }
  // fn(route) whenever the page moves (Twitch's own links, back / forward, navigate()).
  // Returns stop(). Checks the address on history changes and, as a backstop, every second
  // on the shell's frame clock (VR can hold the page's timers back).
  const watchers = new Set();
  let lastHref = location.href, hooked = false;
  function checkMoved() {
    if (location.href === lastHref) return;
    lastHref = location.href;
    const r = route();
    for (const fn of watchers) { try { fn(r); } catch (err) { ns.log.warn('[streamxr] Twitch navigation handler failed:', err); } }
  }
  function onNavigate(fn) {
    watchers.add(fn);
    if (!hooked) {
      hooked = true;
      for (const name of ['pushState', 'replaceState']) {
        const orig = history[name];
        history[name] = function () { const out = orig.apply(this, arguments); Promise.resolve().then(checkMoved); return out; };
      }
      window.addEventListener('popstate', () => Promise.resolve().then(checkMoved));
      const tick = () => { checkMoved(); if (watchers.size) (ns.frameClock ? ns.frameClock.after(1000, tick) : setTimeout(tick, 1000)); };
      tick();
    }
    return () => watchers.delete(fn);
  }

  // ---------------------------------------------------------------- Twitch's own buttons
  const visible = el => !!el && el.getClientRects().length > 0;
  // Press Twitch's button found by `selector` (the first visible one); true if pressed.
  function press(selector) {
    const el = [...document.querySelectorAll(selector)].find(visible);
    if (!el) return false;
    el.click();
    return true;
  }
  // Wait (frame clock) until `test()` is true or `ms` pass; resolves to whether it became true.
  async function until(test, ms = 4000, step = 150) {
    for (let t = 0; t <= ms; t += step) { try { if (test()) return true; } catch (_) { /* not yet */ } await D().sleep(step); }
    return false;
  }

  // Follow / Unfollow the channel whose page is open (its button beside the stream).
  const canFollow = () => !!document.querySelector('[data-a-target="follow-button"]');
  const canUnfollow = () => !!document.querySelector('[data-a-target="unfollow-button"]');
  async function follow() {
    if (!press('[data-a-target="follow-button"]')) return false;
    return until(canUnfollow);
  }
  // Unfollow asks first ("Yes, unfollow"): StreamXR answers yes, as the viewer asked in VR.
  async function unfollow() {
    if (!press('[data-a-target="unfollow-button"]')) return false;
    if (!(await until(() => !!document.querySelector('[data-a-target="modal-unfollow-button"]'), 2500))) return false;
    press('[data-a-target="modal-unfollow-button"]');
    return until(canFollow);
  }

  // Follow (on) or unfollow another channel, `login` (named `name` on its page), through its own
  // button, without touching the stream playing: Twitch's page for that channel's videos is
  // loaded in a hidden frame of its own (Twitch allows framing by itself: x-frame-options
  // SAMEORIGIN), its Follow button (labelled with that channel's name) pressed there, and the
  // frame removed. Moving this page there instead would start a live channel's stream in place
  // of yours (checked 2026-11-16: docs/twitch.md, "Following another channel"). Anything the
  // frame starts playing is muted and paused; if pressing doesn't take, the page is loaded once
  // more and pressed again. Success is Twitch's own answer (isFollowing), not the button's.
  // -> Promise of true when you follow (on) / don't follow it after.
  const FOLLOW_SETTLE_MS = 2500, FOLLOW_TRIES = 3, FOLLOW_LOADS = 2;   // (followChannel: a moment for the frame's page; presses per load; loads)
  async function followChannel(login, name, on) {
    const names = [login, name].filter(Boolean).map(s => String(s).toLowerCase());
    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed;left:-20000px;top:0;width:1280px;height:800px;border:0;pointer-events:none;';
    document.body.appendChild(frame);
    const doc = () => { try { return frame.contentDocument; } catch (_) { return null; } };
    const quiet = () => { const d = doc(); if (d) for (const v of d.querySelectorAll('video')) { v.muted = true; if (!v.paused) v.pause(); } };
    const mine = sel => { const d = doc(); return d ? [...d.querySelectorAll(sel)].find(b => b.getClientRects().length > 0 && names.some(n => (b.getAttribute('aria-label') || '').toLowerCase().includes(n))) : null; };
    const want = on ? '[data-a-target="follow-button"]' : '[data-a-target="unfollow-button"]';
    const done = on ? '[data-a-target="unfollow-button"]' : '[data-a-target="follow-button"]';
    // One load of the page: its button, a moment, then pressed (again while nothing changed:
    // the button shows before Twitch's page is ready to act on it, seen 2026-11-16).
    async function tryOnce() {
      frame.src = `/${encodeURIComponent(login)}/videos?_=${Date.now()}`;
      if (!(await until(() => { quiet(); return mine(want) || mine(done); }, 15000, 250))) return false;
      for (let attempt = 0; attempt < FOLLOW_TRIES; attempt++) {
        await D().sleep(attempt ? 1500 : FOLLOW_SETTLE_MS); quiet();
        if (mine(done)) return true;                     // (as asked: already, or the last press took)
        const b = mine(want);
        if (!b) continue;
        b.click();
        if (!on) {                                       // (Twitch asks first: VR answers yes, as the viewer asked in VR)
          const yes = () => { const d = doc(); return d && d.querySelector('[data-a-target="modal-unfollow-button"]'); };
          if (!(await until(() => { quiet(); return !!yes(); }, 2500))) continue;
          yes().click();
        }
        if (await until(() => { quiet(); return !!mine(done); }, 3000)) return true;
      }
      return false;
    }
    // Twitch's own answer: whether you now follow it as asked, asked a few times (the change
    // takes a moment to reach it). The frame stays meanwhile: Twitch flips its button as soon as
    // it's pressed, before its request is done, and removing the frame then cancels the request
    // (seen 2026-11-16: an unfollow said done that never happened).
    const settled = async () => {
      for (let i = 0; i < 6; i++) { await D().sleep(1000); quiet(); if ((await isFollowing(login).catch(() => null)) === !!on) return true; }
      return false;
    };
    try {
      if ((await isFollowing(login).catch(() => null)) === !!on) return true;   // (already as asked)
      for (let load = 0; load < FOLLOW_LOADS; load++) {
        await tryOnce();
        if (await settled()) return true;
      }
      return false;
    } finally {
      frame.remove();
    }
  }

  // Is the signed-in user following channel `login`? (null signed out)
  async function isFollowing(login) {
    if (!D().signedIn()) return null;
    const d = await D().gql('query($l: String!) { user(login: $l) { self { follower { followedAt } } } }', { l: login });
    return !!D().dig(d, 'user', 'self', 'follower');
  }

  // When the signed-in user followed channel `login` (ms), or null (not following, or signed
  // out): a followers-only chat can ask for a follow of some minutes.
  async function followedAt(login) {
    if (!D().signedIn()) return null;
    const d = await D().gql('query($l: String!) { user(login: $l) { self { follower { followedAt } } } }', { l: login });
    return Date.parse(D().dig(d, 'user', 'self', 'follower', 'followedAt')) || null;
  }

  // The content warning over the player, or null: { text (Twitch's own words), labels
  // (the "It may contain: …" line) }; startWatching() presses its Start Watching.
  function contentGate() {
    const el = document.querySelector('[data-a-target="content-classification-gate-overlay"]');
    if (!visible(el)) return null;
    const text = (el.innerText || '').trim();
    const m = /may contain:\s*([^\n]+)/i.exec(text);
    return { text, labels: m ? m[1].trim() : '' };
  }
  const startWatching = () => press('[data-a-target="content-classification-gate-overlay-start-watching-button"]');

  // The channel-points bonus chest (about every 15 minutes of watching): ready?, and claim it.
  const bonusReady = () => visible(document.querySelector('[aria-label="Claim Bonus"]'));
  async function claimBonus() {
    if (!press('[aria-label="Claim Bonus"]')) return false;
    return until(() => !bonusReady(), 3000);
  }

  // Leave Raid on Twitch's raid banner (while the channel you watch raids another). The
  // banner's markup is unconfirmed (no raid seen in the audit: docs/twitch.md), so: a button
  // inside something marked as a raid's whose text or label says leave, else a button
  // reading "Leave Raid". canLeaveRaid(): is there one now; leaveRaid(): press it (true if
  // pressed).
  function raidLeaveButton() {
    const buttons = [...document.querySelectorAll('button')].filter(visible);
    const words = b => `${b.textContent || ''} ${b.getAttribute('aria-label') || ''} ${b.getAttribute('data-a-target') || ''}`;
    return buttons.find(b => b.closest('[data-a-target*="raid" i], [data-test-selector*="raid" i], [class*="raid" i]') && /leave/i.test(words(b)))
      || buttons.find(b => /^\s*leave raid\s*$/i.test(b.textContent || '')) || null;
  }
  const canLeaveRaid = () => !!raidLeaveButton();
  function leaveRaid() { const b = raidLeaveButton(); if (b) b.click(); return !!b; }

  // Twitch's Low Latency setting (player Settings → Advanced). Twitch saves it in the page's
  // storage (`lowLatencyModeEnabled`, 'true' | 'false'; missing = on, Twitch's default), but its
  // menu keeps its own copy from when the page loaded, and the player's isLiveLowLatency()
  // changes only when the stream reloads: so the setting is read from storage, and changed by
  // pressing Twitch's own switch, which updates all three. The Low Latency row is the one in
  // Advanced without a name of its own (the others are marked mini player, video stats, ad
  // stats), which holds in every language.
  const lowLatencySetting = () => { try { return localStorage.getItem('lowLatencyModeEnabled') !== 'false'; } catch (_) { return true; } };
  async function setLowLatency(on) {
    const btn = document.querySelector('[data-a-target="player-settings-button"]');
    const menu = () => document.querySelector('[data-a-target="player-settings-menu"]');
    if (!btn) return false;
    if (!menu()) btn.click();
    let ok = false;
    const advanced = () => menu() && menu().querySelector('[data-a-target="player-settings-menu-item-advanced"]');
    if (await until(advanced, 1500)) {
      advanced().click();
      const row = () => menu() && [...menu().querySelectorAll('[role="menuitemcheckbox"]')].find(r => !r.querySelector('[data-a-target^="player-settings-submenu-advanced"]'));
      if (await until(row, 1500)) {
        const input = row().querySelector('input');
        if (input && input.checked !== !!on) input.click();
        ok = !!input && input.checked === !!on;
      }
    }
    if (menu()) btn.click();                         // (close Twitch's menu again)
    // (no switch to press, e.g. on a VOD: at least the saved setting, for the next stream)
    if (!ok) try { localStorage.setItem('lowLatencyModeEnabled', String(!!on)); } catch (_) { /* storage blocked */ }
    return ok;
  }

  // Twitch's logo (the "glitch" in the top bar), as a big sharp picture for VR's screen while
  // nothing plays: a Promise of an image, or of null without one. The body in Twitch Purple,
  // the face white (its own colors; the hover animations left out).
  function logo() {
    const svg = document.querySelector('a[data-a-target="home-link"] svg');
    if (!svg) return Promise.resolve(null);
    const copy = svg.cloneNode(true);
    for (const a of copy.querySelectorAll('animate, animateTransform')) a.remove();
    const src = [...svg.querySelectorAll('polygon, path')], dst = [...copy.querySelectorAll('polygon, path')];
    src.forEach((el, i) => {
      const m = /rgba?\((\d+), (\d+), (\d+)/.exec(getComputedStyle(el).fill || '');
      const white = m && +m[1] > 230 && +m[2] > 230 && +m[3] > 230;
      dst[i].setAttribute('fill', white ? '#ffffff' : '#9147ff');
    });
    for (const el of [copy, ...copy.querySelectorAll('*')]) { el.removeAttribute('class'); el.removeAttribute('style'); }
    copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    copy.setAttribute('width', '900'); copy.setAttribute('height', '900');
    const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
    return new Promise(resolve => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });
  }

  // Redeem one of the channel's own rewards (one that asks for no text) through Twitch's own
  // rewards popup, as a click would (checked 2026-11-16: docs/twitch.md, "Redeeming a reward"):
  // the channel-points button opens it (Twitch's one-time intro is passed with its "Get
  // Started!"), the reward's tile (`rewardListItem`, found by its title) opens its page, and
  // that page's button (the component with the reward's `cost`) redeems; the popup is closed
  // after. -> Promise of 'ok' | 'disabled' (Twitch's button is greyed: too few points, a
  // cooldown …) | 'missing' (the popup or the reward wasn't found).
  const rewardPopup = () => document.querySelector('.reward-center__content');
  const fiberProps = el => { const k = el && Object.keys(el).find(x => x.startsWith('__reactFiber')); return k ? el[k] : null; };
  // The reward page's redeem button: the button under a component whose props hold `cost` and `text`.
  function redeemButton(cost) {
    const pop = rewardPopup();
    for (const b of pop ? pop.querySelectorAll('button') : []) {
      for (let f = fiberProps(b), i = 0; f && i < 14; f = f.return, i++) {
        const p = f.memoizedProps;
        if (p && typeof p === 'object' && 'cost' in p && 'text' in p) { if (+p.cost === +cost) return b; break; }
      }
    }
    return null;
  }
  async function redeemReward({ title, cost }) {
    const close = () => { const pop = rewardPopup(), x = pop && [...pop.querySelectorAll('button[aria-label="Close"]')][0]; if (x) x.click(); };
    if (!rewardPopup()) { if (!press('[data-test-selector="community-points-summary"] button')) return 'missing'; }
    if (!(await until(rewardPopup, 4000))) return 'missing';
    const intro = [...rewardPopup().querySelectorAll('button')].find(b => /^Get Started/i.test(b.innerText.trim()));
    if (intro) { intro.click(); await D().sleep(800); }
    const want = String(title).trim().toLowerCase();
    let tile = null;
    await until(() => (tile = [...rewardPopup().querySelectorAll('[class*="rewardListItem"]')].find(t => t.innerText.toLowerCase().includes(want))), 4000);
    const open = tile && tile.querySelector('button');
    if (!open) { close(); return 'missing'; }
    open.click();
    let btn = null;
    if (!(await until(() => (btn = redeemButton(cost)), 4000))) { close(); return 'missing'; }
    if (btn.disabled) { close(); return 'disabled'; }
    btn.click();
    // (done when the reward's button is gone: Twitch shows its "redeemed" page, or goes back)
    const done = await until(() => !redeemButton(cost) || redeemButton(cost) !== btn, 6000);
    await D().sleep(600);
    close();
    return done ? 'ok' : 'missing';
  }

  ns.twitchPage = {
    route, onChannelPlayer, navigate, onNavigate, press, until, logo,
    canFollow, canUnfollow, follow, unfollow, followChannel, isFollowing, followedAt,
    contentGate, startWatching, bonusReady, claimBonus, redeemReward, lowLatencySetting, setLowLatency, canLeaveRaid, leaveRaid,
  };
})(globalThis.__streamxr = globalThis.__streamxr || {});
