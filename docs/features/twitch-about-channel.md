# Twitch: the About and Channel panels

What StreamXR's About panel (`src/sites/twitch/page/provider/about.js`) and Channel panel
(`channel.js`) cover, from least to most work. The plan is in [twitch.md](../twitch.md)
("Panels plan", build step 4). Tick items off when they work in VR.

## About (1.0.18-1.0.19; works in the headset, 2026-11-10)

- [x] Stream tab, live: viewers and uptime, the title, category, tags, content labels, when it
      started; offline: the last stream; a VOD ("Video"): views, date, length, title,
      category, kind.
- [x] Stream Together partners as tiles after it (picture, name, viewers); picking one opens
      their stream.
- [x] Chapters (a VOD with chapters): rows that jump there, the playing one outlined.
- [x] Channel tab: description, followers, team, goals with progress, the next scheduled
      streams, social links, panels' text; each section under a bold title (1.0.19), a panel
      whose title is only in its picture captioned by its link's site in words ("Discord",
      "Donate (Streamlabs)"), a text-only one without a title; 1.0.21 (to recheck): panels' Markdown read
      as text (headings bold, bullets, links as words), a panel's first heading as its title.
- [x] The title on the controls panel opens (or folds) the Stream tab.

## Channel (1.0.18; works in the headset, 2026-11-10)

- [x] Header: banner, picture, name with the partner badge, followers.
- [x] Follow / Following for the channel playing (Twitch's own button; unfollowing asks).
- [x] Home: the live stream (or the latest video) as the featured card; opens it.
- [x] Videos: Past broadcasts / Highlights / Uploads (the newest 30), paging; a card opens it.
- [x] Clips: 24 hours / 7 days / 30 days / All time (the most viewed 30); a card plays the
      clip (as just the clip).
- [x] Schedule and About pages.
- [x] The channel name on the controls panel opens (or folds) it on the playing channel; it
      follows the playing channel (e.g. after a raid).

## Later

- [x] The Stream tab's category and tags clickable: the category's live channels, a tag
      filtering them (1.0.22, works with the Browse panel).
- [x] "Load more" past the first 30 in the Channel panel's Videos and Clips, through Twitch's page (1.0.36, works)
      (as Browse's since 1.0.25; decided: twitch.md, "The big
      picture").
- [x] Opening another channel's panel from a chat message: a person button beside Reply on a pointed-at
      message, live or replay (1.0.39, works). From a card: its channel picture (Browse, More like this,
      Following; 1.0.45, works).
- [x] The extensions line in About's Stream tab: the extensions a live stream uses, named, "on Twitch's
      page only, not in VR" (1.0.36, works).
- [x] Following / unfollowing a channel other than the one playing (1.0.54-1.0.58, works: that channel's
      Videos page in a hidden frame, your stream untouched; Twitch's button is only on
      its own page).

## Deferred

(none yet)
