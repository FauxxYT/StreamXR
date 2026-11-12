# Twitch: the Browse and Search panels

What StreamXR's Browse panel (`src/sites/twitch/page/provider/browse.js`) and Search
(`search.js`) cover, from least to most work. The plan is in [twitch.md](../twitch.md)
("Panels plan", build step 5). Tick items off when they work in VR.

## Browse (1.0.22; works in the headset, 2026-11-10)

- [x] Categories: box-art cards (3:4) by viewers; Twitch's category tags as pills (the first 16).
- [x] Opening a category: a tab named after it, its live streams, its viewers and followers.
- [x] Live Channels: live streams across Twitch.
- [x] Sort (Recommended, Viewers high / low, Recently started) and Language dropdowns on Live
      Channels and a category.
- [x] Stream cards: preview, LIVE, viewers, the channel's picture by the title, the channel's
      name, the tags as small pills; a card opens the stream (VR follows). The tags scroll while the card
      is pointed at (1.0.23), and at rest the one that doesn't fit shows cut (1.0.24, to recheck);
      they aren't clickable on a card.
- [x] From the About panel: the category opens it here, a tag opens Live Channels with that
      tag (a pill; All clears it).

## Search (1.0.22; works in the headset, 2026-11-10)

- [x] The search bar over the video: suggestions while typing (a channel with ● when live
      opens it; a category opens it in Browse; a phrase searches).
- [x] Results in the middle: Channels (round pictures, LIVE), Categories (box art), Videos,
      as tabs with counts; a result opens it.

## Later

- [x] "Load more" past the first 30 through Twitch's page (1.0.25, works): Categories (no tag),
      Live Channels (a tag at most), a category; the page moves to that list, the stream plays
      on in its mini player. With a language chosen, or a category tag, a list stays at 30.
- [x] The vertical pages (Games, IRL, Music & DJs, Creative, Esports) as tabs, their shelves as
      pills, read through Twitch's page (1.0.26, works).
- [x] More category tags: an All tags menu at the Categories pills row's right end, every tag (1.0.36, works).
- [x] A tag search on Live Channels and inside a category (Twitch's "Search tags"): the Tags chip turns the
      pills row into a field with Twitch's matching stream tags; picking one filters the list (1.0.36, works; the chip shows a search icon since 1.0.37).
- [x] An opened category's row as Live Channels' (an All pill, the tag beside it); its viewers in its tab
      (1.0.38, works).

## Deferred

(none yet)
