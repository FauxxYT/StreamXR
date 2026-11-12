// Twitch's "About" panel (Info style), left of the Safe Zone, open the first time. Tabs:
//   Stream (a live stream: its title, category, tags, content labels, when it started, the
//     extensions it uses (named: they work on Twitch's page only); an
//     offline channel: its last stream; a VOD: "Video", its title, views, date, length,
//     category and kind), with the channels streaming together (Stream Together) as small tiles
//     after it: picking one opens their stream. The category and each tag are links: they open
//     the Browse panel on that category, or on live channels with that tag.
//   Chapters (a VOD with chapters): the category changes, each a row that jumps there; the
//     playing one outlined.
//   Channel: the channel's description, followers, team, its active goals with progress, the
//     next scheduled streams, its social links and its panels' text (their pictures can't be
//     drawn in VR: an image-only panel shows its link). Links show as text: VR doesn't open
//     other sites.
// The tab is remembered. A panel controller: see panels.js. Extra calls for the controls panel:
//   showStream()   the title was clicked: fold the panel if it shows the Stream tab, else open it there
//   frame.st used: watched, details (the provider's: { kind: 'channel', channel } | { kind:
//   'vod', vod, channel } | { kind: 'clip' }), chapters, time (a VOD's place).
//   actions used: seekTo(s), navigate(path).
(function (ns) {
  'use strict';

  const TAB_KEY = 'twAboutTab';                 // remembered tab (storage.js name)
  const TAB_IDS = ['stream', 'chapters', 'channel'];
  const REFRESH_MS = 60000;                     // goals, partners and the schedule: read again this often
  const tr = (key, vars) => ns.i18n.t(key, vars);   // words in the interface language (strings-en.js)
  const C = () => ns.twitchChannel;
  const lang = () => ns.i18n.current();
  const whole = n => { try { return Number(n).toLocaleString(lang()); } catch (_) { return String(n); } };
  const clock = t => ns.vrPanelUI.formatTime(t);
  const dateTime = ms => { try { return new Date(ms).toLocaleString(lang(), { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); } catch (_) { return ''; } };
  const date = ms => { try { return new Date(ms).toLocaleDateString(lang(), { month: 'short', day: 'numeric', year: 'numeric' }); } catch (_) { return ''; } };

  function create(host) {
    const { actions } = host;
    let tab = 'stream', page = 0, current = -1, jump = true;
    { const t = ns.storage.get(TAB_KEY); if (TAB_IDS.includes(t)) tab = t; }
    let shownTab = 'stream', scroll = { stream: 0, channel: 0 };
    // Extras for the channel shown, loaded in the background: { login, at (ms), goals,
    // schedule, partners, busy, version }.
    let extra = { login: '', at: -Infinity, goals: [], schedule: [], partners: [], extensions: [], busy: false, version: 0 };
    let lastChapters = [], lastPeople = [], lastLinks = [];   // (what the last draw showed, for its clicks)

    function loadExtra(ch) {
      if (!ch) return;
      if (extra.login !== ch.login) { extra = { login: ch.login, at: -Infinity, goals: [], schedule: [], partners: [], extensions: [], busy: false, version: 0 }; scroll = { stream: 0, channel: 0 }; }
      const now = performance.now(), e = extra;
      if (e.busy || now - e.at < REFRESH_MS) return;
      e.busy = true; e.at = now;
      Promise.all([
        C().goals(ch.login).then(g => { e.goals = g; }, () => {}),
        C().schedule(ch.login).then(s => { e.schedule = s.filter(x => x.start && x.start > Date.now() - 3600000).slice(0, 5); }, () => {}),
        ch.live && ch.id ? C().partners(ch.id).then(p => { e.partners = p; }, () => {}) : Promise.resolve(e.partners = []),
        ch.live ? C().extensions(ch.login).then(x => { e.extensions = x; }, () => {}) : Promise.resolve(e.extensions = []),
      ]).then(() => { e.busy = false; e.version++; });
    }

    // The Stream tab's text (live, offline, or a VOD).
    function streamText(d, ch) {
      if (d.kind === 'vod' && d.vod) {
        const v = d.vod, kind = { ARCHIVE: 'tw.about.pastBroadcast', HIGHLIGHT: 'tw.about.highlight', UPLOAD: 'tw.about.upload', PAST_PREMIERE: 'tw.about.premiere' }[v.type];
        return { header: [ns.vrKit.viewsText(whole(v.views)), v.publishedAt ? date(v.publishedAt) : '', clock(v.length)].filter(Boolean).join('  ·  '),
          text: [v.title, '', v.game ? tr('tw.about.category', { name: v.game }) : '', kind ? tr(kind) : ''].filter((l, i) => l || i === 1).join('\n') };
      }
      const s = ch && ch.live;
      if (!s) {
        const last = ch && ch.lastBroadcast;
        return { header: tr('tw.offline'), text: last ? [tr('tw.about.lastStream'), last.title, last.game ? tr('tw.about.category', { name: last.game }) : '',
          last.startedAt ? tr('tw.about.streamedOn', { date: dateTime(last.startedAt) }) : ''].filter(Boolean).join('\n') : '' };
      }
      // (the category and each tag are links: they open the Browse panel on them)
      let text = '';
      const links = [];
      const line = (t, words = []) => {
        if (text) text += '\n';
        let from = 0;
        for (const w of words) {
          const i = t.indexOf(w.text, from);
          if (i < 0) continue;
          links.push({ start: text.length + i, length: w.text.length, clickable: true, open: w.open });
          from = i + w.text.length;
        }
        text += t;
      };
      line(s.title); line('');
      if (s.game) line(tr('tw.about.category', { name: s.game.name }), [{ text: s.game.name, open: { category: s.game.slug, name: s.game.name } }]);
      if (s.tags && s.tags.length) line(tr('tw.about.tags', { tags: s.tags.join(', ') }), s.tags.map(t => ({ text: t, open: { tag: t } })));
      if (s.labels && s.labels.length) line(tr('tw.about.labels', { labels: s.labels.map(l => l.name).join(', ') }));
      if (s.startedAt) line(tr('tw.about.started', { date: dateTime(s.startedAt) }));
      // (the stream's extensions: Twitch's page draws them over or beside the video; VR can't)
      if (extra.extensions.length) { line(''); line(tr('tw.about.extensions', { names: extra.extensions.map(x => x.name).join(', ') })); }
      return { header: [ns.vrKit.viewsText(whole(s.viewers), true), s.startedAt ? tr('tw.liveFor', { time: clock((Date.now() - s.startedAt) / 1000) }) : ''].filter(Boolean).join('  ·  '),
        text, links };
    }

    // The Channel tab's text, in sections, each with a bold title: { text, headings: [{ start,
    // length }] }. Channel panels' text is Markdown: shown as plain lines, its headings bold,
    // list items as bullets, links as their words. A panel without a title (its title is in
    // its picture, which VR can't draw) takes its text's first heading as its title, else its
    // link's site in words ("Discord"; "Donate (Streamlabs)" for a donation site, "Shop
    // (Mega64)" for a shop, "Subscribe" for Twitch's subscribe page); one with only text shows
    // it without a title. A panel's link shows short (site and path) under it.
    const DONATE = /(^|\.)(streamlabs|streamelements|paypal|ko-fi|tipeeestream|buymeacoffee|throne|tiltify)\./i;
    function urlOf(url) { try { return new URL(url); } catch (_) { return null; } }
    function linkName(url) {
      const u = urlOf(url);
      if (!u) return '';
      const host = u.hostname.replace(/^www\./, ''), parts = host.split('.');
      const main = parts.length > 1 ? parts[parts.length - 2] : parts[0];
      const name = main.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('-');   // ("discord" -> "Discord")
      if (/(^|\.)twitch\.tv$/.test(host) && /\/subscribe\b/.test(u.pathname)) return tr('tw.about.subscribe');
      if (DONATE.test(`.${host}.`)) return tr('tw.about.donate', { site: name });
      if (/^(shop|store|merch)\./.test(host)) return tr('tw.about.shop', { site: name });
      return name;
    }
    // A link as short text: its site and path, without the query ("twitter.com/mega64").
    const shortLink = url => { const u = urlOf(url); return u ? `${u.hostname.replace(/^www\./, '')}${u.pathname.replace(/\/$/, '')}` : String(url || ''); };
    // Markdown -> [{ text, heading }] lines (a blank one between paragraphs).
    function markdown(md) {
      const out = [], inline = s => s.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/(\*\*|__)(.+?)\1/g, '$2').replace(/(^|[\s(])([*_])([^\s*_](?:[^*_\n]*?[^\s*_])?)\2(?=$|[\s).,!?:;])/g, '$1$3')   // (bold, then italics)
        .replace(/`([^`]+)`/g, '$1').replace(/\\([*_#[\]()+-])/g, '$1').trim();
      let blank = false;
      for (const raw of String(md || '').replace(/\r/g, '').split('\n')) {
        const line = raw.trim();
        if (!line) { blank = out.length > 0; continue; }
        if (blank) out.push({ text: '' });
        blank = false;
        const h = /^#{1,6}\s*(.+?)\s*#*$/.exec(line), li = /^[+*-]\s+(.*)$/.exec(line);
        if (h) out.push({ text: inline(h[1]), heading: true });
        else if (li) out.push({ text: `•  ${inline(li[1])}` });
        else out.push({ text: inline(line) });
      }
      return out.filter(l => l.heading ? l.text : true);
    }
    const plainLines = text => String(text || '').split('\n').map(t => ({ text: t }));
    function channelText(ch) {
      const sections = [];                               // [{ title, lines: [{ text, heading }] }]
      const facts = [tr('tw.followers', { n: whole(ch.followers) }), ch.team ? tr('tw.about.team', { name: ch.team }) : ''].filter(Boolean).join('  ·  ');
      sections.push({ title: tr('tw.about.aboutHeading', { name: ch.name }), lines: [...(ch.description ? [...plainLines(ch.description), { text: '' }] : []), { text: facts }] });
      if (extra.login === ch.login && extra.goals.length) {
        sections.push({ title: tr('tw.about.goals'), lines: extra.goals.map(g => ({ text: tr('tw.about.goal', { text: g.description || '', current: whole(g.current), target: whole(g.target) }) })) });
      }
      if (extra.login === ch.login && extra.schedule.length) {
        sections.push({ title: tr('tw.about.schedule'), lines: extra.schedule.map(s => ({ text: `${dateTime(s.start)}  ·  ${[s.title, s.categories.join(', ')].filter(Boolean).join('  ·  ')}` })) });
      }
      if ((ch.socials || []).length) sections.push({ title: tr('tw.about.socials'), lines: ch.socials.map(s => ({ text: `${s.title || s.name}: ${shortLink(s.url)}` })) });
      for (const p of ch.panels || []) {
        const lines = markdown(p.text);
        let title = p.title || '';
        if (!title && lines.length && lines[0].heading) { title = lines.shift().text; while (lines.length && !lines[0].text) lines.shift(); }
        if (!title && p.link) title = linkName(p.link);
        if (p.link) lines.push(...(lines.length ? [{ text: '' }] : []), { text: shortLink(p.link) });
        if (title || lines.length) sections.push({ title, lines });
      }
      let text = '';
      const headings = [];
      const add = (t, heading) => { if (heading && t) headings.push({ start: text.length, length: t.length }); text += t; };
      sections.forEach((s, i) => {
        if (i) text += '\n\n';
        const all = [...(s.title ? [{ text: s.title, heading: true }] : []), ...s.lines];
        all.forEach((l, k) => { if (k) text += '\n'; add(l.text, l.heading); });
      });
      return { text, headings };
    }

    function model(frame) {
      const st = frame.st, d = st.details || null, w = st.watched || null;
      const ch = d && d.channel ? d.channel : null;
      loadExtra(ch);
      const chapters = lastChapters = (d && d.kind === 'vod' && d.vod ? d.vod.chapters : []) || [];
      const vod = !!(d && d.kind === 'vod');
      const tabs = [{ id: 'stream', label: vod ? tr('tw.about.video') : tr('tw.about.stream') },
        ...(chapters.length ? [{ id: 'chapters', label: tr('tw.about.chapters') }] : []),
        ...(ch ? [{ id: 'channel', label: tr('tw.about.channel') }] : [])];
      const t = shownTab = tabs.some(x => x.id === tab) ? tab : 'stream';
      // The playing chapter: the last one started (a VOD's place: st.chat.position, the whole VOD's time).
      const time = st.chat && st.chat.mode === 'replay' ? st.chat.position : (st.time || 0);
      let cur = -1;
      chapters.forEach((c, i) => { if (c.start <= time + 0.25) cur = i; });
      const per = host.perPage, pageCount = Math.max(1, Math.ceil(chapters.length / per));
      if (jump || cur !== current) page = Math.max(0, Math.floor(Math.max(0, cur) / per));
      current = cur; jump = false;
      page = Math.min(page, pageCount - 1);
      let content;
      const people = lastPeople = t === 'stream' && ch && ch.live && extra.login === ch.login ? extra.partners : [];
      if (!w || !d) content = { kind: 'message', text: w ? tr('tw.loading') : tr('tw.about.nothing'), spinner: !!w };
      else if (d.kind === 'clip') content = { kind: 'message', text: tr('tw.clipNote') };
      else if (t === 'chapters') {
        content = { kind: 'paged', current: cur, page, pageCount, emptyText: '',
          rows: chapters.map((c, i) => ({ number: i + 1, title: c.title, label: clock(c.start) })) };
      } else if (t === 'channel') {
        const x = channelText(ch);
        content = { kind: 'text', header: '', text: x.text, headings: x.headings, links: [], emptyText: '' };
      }
      else {
        const s = streamText(d, ch);
        lastLinks = s.links || [];
        content = { kind: 'text', header: s.header, text: s.text, links: lastLinks.map(k => ({ start: k.start, length: k.length, clickable: true })), emptyText: tr('tw.about.noInfo'),
          people: people.map(p => ({ name: p.name, avatar: p.avatar, line: p.viewers ? ns.vrKit.viewsText(whole(p.viewers), true) : '' })),
          peopleTitle: people.length ? tr('tw.about.together') : '' };
      }
      const m = { tabs, tab: t, content, scroll: scroll[t] || 0, now: frame.now / 1000 };
      const key = [t, tabs.map(x => x.label).join(','), JSON.stringify(content), cur, page, Math.round(scroll[t] || 0),
        content.spinner ? Math.floor(frame.now / 33) : ''].join('#');
      return { model: m, key };
    }

    function afterDraw() { if (shownTab in scroll) scroll[shownTab] = host.style.shownScroll(); }

    function event(ev) {
      const v = ev.value;
      if (ev.type === 'tab') { tab = v; jump = true; ns.storage.set(TAB_KEY, tab); }
      else if (ev.type === 'page') page = v === 'next' ? page + 1 : Math.max(0, page - 1);
      else if (ev.type === 'row') { const c = lastChapters[+v]; if (c && actions.seekVod) actions.seekVod(c.start); }
      else if (ev.type === 'person') { const p = lastPeople[+v]; if (p && actions.navigate) actions.navigate(`/${p.login}`); }
      else if (ev.type === 'link') {                     // the category or a tag: the Browse panel on it
        const k = lastLinks[+v], b = host.panel('browse');
        if (!k || !b) return;
        if (k.open.category) b.openCategory(k.open.category, k.open.name);
        else if (k.open.tag) b.openTag(k.open.tag);
      }
      else if (ev.type === 'scroll' && shownTab in scroll) scroll[shownTab] = Math.max(0, Math.min(host.style.maxScroll(), v));
    }

    // The title on the controls panel: open on the Stream tab, or fold if it shows it.
    function showStream() {
      if (host.isOpen() && shownTab === 'stream') { host.close(); return; }
      host.open();
      tab = 'stream'; jump = true; ns.storage.set(TAB_KEY, tab);
    }

    return { model, event, afterDraw, opened: () => { jump = true; }, showStream };
  }

  ns.twVr = ns.twVr || {};
  ns.twVr.aboutPanel = { create };
})(globalThis.__streamxr = globalThis.__streamxr || {});
