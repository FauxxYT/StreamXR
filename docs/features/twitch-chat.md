# Twitch: the Chat panel

What Twitch's chat does and how much of it StreamXR's Chat panel (`src/sites/twitch/page/provider/chat.js`)
covers, from least to most work. The plan is in [twitch.md](../twitch.md) ("Panels plan", build
step 3); what Twitch's chat sends is in its "Live chat in full" section. Tick items off when
they work in VR.

## Reading (1.0.13; works in the headset, 2026-11-10)

- [x] Live chat over Twitch's chat socket (anonymous or signed in), following the newest;
      scrolling back pauses it, "Jump to newest" (with a count) resumes.
- [x] The last 50 messages first (signed in only: Twitch gives them only then).
- [x] Names in the user's color, lightened when too dark to read; no pictures (`avatar: false`).
- [x] Badges (the channel's own and Twitch's), emotes, GIFs (a still picture), cheers (their
      pictures).
- [x] "Replying to @name: …" and "First message in this chat" lines above a message.
- [x] Cards: subs and gifts, raids, announcements (in their color), watch streaks, Highlighted
      messages.
- [ ] Deleted messages and timed-out / banned users' messages say so; a cleared chat says so. (not seen yet)
- [x] Twitch's notices (slow mode and the other modes) in grey.
- [ ] Messages from users you blocked are left out (signed in). (not seen yet)
- [x] The pinned message in the banner, kept up to date (pin, unpin, its end time).
- [ ] A raid this channel is making: a card with the countdown and a bar. (not seen yet)
- [x] A VOD's chat replay (past broadcasts and highlights) following the video: a pause stops
      it, a jump starts it again there; pointing at a message shows its time, which jumps the
      video there (not while a clip plays).

## Writing (1.0.14-1.0.17; works in the headset, 2026-11-10)

- [x] The message field (signed in) with Send; Twitch's refusals shown.
- [x] The chat's rules: followers-only (with its minutes, counting down after you follow: the
      message and countdown work), subscribers-only (instead of the field, saying how to chat);
      followers-only, emote-only and slow mode (with its countdown after you send) on a line over
      the field (1.0.16, works); moderators, VIPs and the broadcaster aren't held by them.
- [x] Reply on a pointed-at message.
- [x] The Commands popup (Twitch-only sources; with the keyboard up too since 1.0.17).
- [x] The emote button: the keyboard's emoji pages with your emotes (the channel's first, then
      Twitch's and your others; Twitch's "recent" list not used yet).
- [ ] Leave Raid on the raid card (Twitch's own button; its markup is unconfirmed, so the button
      greys out when it can't be found).
- [x] Your own message shows in the list after sending (Twitch doesn't send it back), "/me" as an
      action; other "/" commands say "Not in VR".

## Channel points (1.0.31; works in the headset except drops, 2026-11-10)

- [x] The Points button on the controls panel (signed in, live): the balance, tonal while the
      bonus chest waits.
- [x] Its menu: the balance (the channel's own points name), Claim bonus (Twitch's own button),
      the watch streak here, the channel's rewards with costs (dimmed when unaffordable or off).
- [ ] The drops rows: drops in progress for the stream's game (minutes and a bar). Not tested
      yet (the maintainer, 2026-11-10): needs a stream in a game with a drop campaign you're
      progressing.
- [x] A floating note when the bonus chest comes up ("Bonus ready: press to claim", for 12 seconds;
      pressing it claims the bonus) (1.0.42, works: shows with the panels hidden, pressing claims it).
      Fades after 12 seconds (works). Over the Settings popup it clipped into it: since 1.0.44 it rises above
      the popup while that's open and fades out while a controls-panel menu is (works).
- [ ] Redeeming a reward in VR: one that asks for no text, from the Points menu after a confirm, through
      Twitch's own rewards popup (1.0.50, to test). One that asks for text (typed in Twitch's chat box,
      like Highlight My Message) stays Twitch's page's for now.

## Cards above the chat (1.0.32; works in the headset, 2026-11-10)

- [x] The poll: time left, votes, a bar per choice; Ended after it closes.
- [x] The prediction: time left, Locked, then the result for two minutes (the winner ticked);
      blue and pink outcome bars with their points.
- [x] The hype train: level, time left, the bar to the next level.
- [x] The channel's goals (followers, subs).
- [x] Every card folds (tap it; 1.0.33), remembered for each kind of card; goals start folded.
- [x] Folded cards as pills in one row above the open ones: icon, a short label (only the time
      left or the percentage when the row is crowded), a chevron (1.0.34).
- [ ] Voting in a poll and predicting from VR (later: Twitch's own buttons, as Follow).
- [x] The top supporters' line above the chat (1.0.35): the top 3 gift givers, then cheerers,
      taking turns every 10 seconds; medals; Settings → Chat → Top supporters line hides it.

## Later

- [ ] A fold animation for the cards above the chat (Twitch's and YouTube's poll card): they
      fold and unfold at once today (the maintainer, 2026-11-16: not now).
- [x] Chat settings in Settings → Chat (1.0.29: filters, replies, timestamps, readable colors, GIFs;
      1.0.35: the top supporters' line).
- [x] Animated emotes, cheers and GIFs (S8; 1.0.59, works on PCVR; not yet checked on the Steam Frame itself): Settings → Chat → Animated emotes, Animate GIFs
      (Twitch's own switches) and Animation frame rate (5-30 fps, 10 by default).
- [ ] Shared chat (Stream Together): the partner channel's badge on its messages.

## Deferred

(none yet)
