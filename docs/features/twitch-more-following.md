# Twitch: More like this, Following and Settings

What StreamXR's More like this panel (`src/sites/twitch/page/provider/recs.js`), Following
and Settings cover, from least to most work. The plan is in [twitch.md](../twitch.md)
("Panels plan", build step 6). Tick items off when they work in VR.

## More like this (1.0.27; works in the headset, 2026-11-10)

- [x] A live stream: "Viewers also watch" (Twitch's own five for this channel, from its side
      menu) and "More in <category>" (the category's live streams by viewers, this one left
      out).
- [x] A VOD or a clip: "More from <channel>" (its other videos, newest first).
- [x] A card opens it in Twitch's page (VR follows); the lists follow what's playing.

## Following (1.0.28; works in the headset, 2026-11-10; signed in)

- [x] Live, Videos, Categories, Channels (the page's saved queries) and Notifications (a
      notification leading to a Twitch page opens it; a category opens in Browse, a channel in
      the Channel panel).
- [ ] "X is live" note (1.0.30, a floating note above the controls panel since 1.0.41; testing deferred until a followed channel goes live: known-issues.md): a followed channel going live (checked every minute)
      shows a "Live now" button on the controls panel for 12 s with the stream's card above it
      (a site button's teaser, until S16); either opens the stream.

## Settings (1.0.29; works in the headset, 2026-11-10)

- [x] The Chat tab (Twitch's own page showing the saved values: not checked yet): Hide filtered messages and its four kinds, Replies (Expanded / Minimum),
      Timestamps, Readable name colors (StreamXR's own), GIFs in chat; Twitch's saved where
      Twitch keeps them, and the chat follows them at once.
- [x] Text size (Small / Default / Bigger / Biggest, Twitch's own setting; 1.0.45, works), and a gear on the chat
      that opens this tab (1.0.45, works).
- [x] Animated emotes, Animate GIFs, Animation frame rate (1.0.59, works on PCVR and on the Steam Frame itself, 2026-11-28). Still to come: message effects.
- [x] Top supporters line (StreamXR's own, on by default; 1.0.35), shown or hidden at once.

## Deferred

(none yet)
