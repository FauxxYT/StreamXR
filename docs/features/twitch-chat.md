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

## Channel points (1.0.31, to test)

- [ ] The Points button on the controls panel (signed in, live): the balance, tonal while the
      bonus chest waits.
- [ ] Its menu: the balance (the channel's own points name), Claim bonus (Twitch's own button),
      the watch streak here, drops in progress for the stream's game (minutes and a bar), the
      channel's rewards with costs (dimmed when unaffordable or off).
- [ ] Redeeming a reward in VR (later: some ask for text; Twitch's own reward buttons).

## Later

- [ ] Chat settings in Settings → Chat (Twitch's own values: filters, timestamps, readable
      colors …: twitch.md, "Chat settings in VR").
- [ ] Animated emotes and GIFs (S8), timestamps (S6), the leaderboard line (S5), polls,
      predictions, hype trains and goals above the chat (S4, step 7).
- [ ] Shared chat (Stream Together): the partner channel's badge on its messages.

## Deferred

(none yet)
