# Twitch notes

What has been learned about Twitch's pages, data and player for StreamXR's Twitch site layer
(`src/sites/twitch/`, built for 2.0.0). First audit: 2026-11-10, **signed out**, English
Twitch, desktop Chromium. Twitch changes often (its web app is "Twilight": React, a new build
every few days), so re-check a fact live when something stops working. The plan for the
site layer is at the end; how site layers fit the shell is in
[ARCHITECTURE.md](../ARCHITECTURE.md). Colors: [design-choices.md](design-choices.md),
"Twitch's colors". Permissions: optional, each user turns Twitch on (decided 2026-11-28:
design-choices.md, "Turning a site on"; whats-left.md, the Twitch item).

## The site modules (`src/sites/twitch/page/`, built 2026-11-10)

The `twitch-*.js` files are the **only place** that reads, clicks or requests anything from
Twitch (as YouTube's). Loaded once each user turns Twitch on (since 1.0.60: an optional
host permission; `background.js` registers the scripts listed in `src/sites/twitch/home/site.js`;
before that, by `manifest.json` for development); checked live against Twitch in a browser (signed out from a local page,
signed in in a Twitch tab).

- `twitch-data.js` (`ns.twitchData`): `gql(query, vars)` (StreamXR's own query text, the
  `Client-Id` from the page's `window.clientId`, the sign-in token when signed in),
  `saved(name, vars)` (the page's saved queries, for the Following lists; hashes kept current
  from the page's own requests), `watchPage()` / `pageAnswers(name)` / `onPageAnswer(fn)`
  (what the page itself fetched: the "load more" lists), `listen(topic, fn)` (live-update
  topics through the page's client), picture helpers.
- `twitch-player.js` (`ns.twitch`): the player core (`mediaPlayerInstance`), playback, seek
  (VODs), volume, speed (VODs), qualities and Auto, latency and Low Latency, `on(event, fn)`,
  `ad()` (from the countdown: remaining seconds, the label, the muted stream beside it),
  `displayAd()`.
- `twitch-page.js` (`ns.twitchPage`): `route()` (home / channel / vod / clip / directory /
  category / search), `navigate(path)`, `onNavigate(fn)`, and Twitch's own buttons:
  `follow()` / `unfollow()` (with its "Yes, unfollow"), `isFollowing(login)`,
  `contentGate()` / `startWatching()`, `bonusReady()` / `claimBonus()`.
- `twitch-chat.js` (`ns.twitchChat`): `connect({ onMessage, onStatus })` (IRC: anonymous or
  signed in, `join(login)`, `send(text, replyToId)` with Twitch's answer, reconnecting),
  messages as plain objects (`message`, `event`, `delete`, `clear`, `room`, `self`,
  `notice`), `pieces(msg)` (text, emotes, GIFs), `history(login)`, `badges(login)`,
  `emoteSets(channelId)`, `cheermotes(login)` / `cheerImage()`, `blocked()`,
  `replay(videoId, offset)`.
- `twitch-browse.js` (`ns.twitchBrowse`): `featured()`, `streams(opts)`, `categories(tagIds)`,
  `category(slug, opts)`, `categoryTags(text)`, `streamTags(text)`, `suggestions(text)`,
  `search(term)`, `followedLive()`, `followedCategories()`, `notifications()`.
- `twitch-channel.js` (`ns.twitchChannel`): `channel(login)`, `videos(login, type, sort)`,
  `clips(login, period)`, `schedule(login)`, `vod(id)`, `goals(login)`, `poll(login)`,
  `partners(channelId)`, `points(login)`, `streaks()`, `drops()`; added in step 2:
  `storyboard(url)` (a VOD's seek previews) and `clip(slug)`; `twitchPage.logo()`.

Learned in step 2 (2026-11-10):
- **A VOD's seek previews** (`seekPreviewsURL`, a JSON on CloudFront): `[{ quality: "low" |
  "high", count, cols, rows, width, height, interval (seconds per tile), images: [file names
  next to the JSON] }]` (e.g. high: 220×124 tiles, 5 × 10 per sheet, 4 sheets, 200 tiles). A
  stream still being processed answers **403** (no previews yet).
- `clip(slug: ID!) { … video { id } videoOffsetSeconds }`, `stream { restriction { type } }`
  and `video { restriction { type } }` work raw (null when unrestricted).
- **The VR buttons' places:** the player's `.player-controls__right-control-group` (its first
  child), and the top bar's `.top-nav__menu` last child (its right-hand side). Twitch's own
  class names are build hashes, so StreamXR adds its own buttons rather than copying Twitch's.
- **Low Latency** (player Settings → Advanced): Twitch saves it in `localStorage`
  `lowLatencyModeEnabled` (`'true'` / `'false'`; missing = on). Its menu keeps its own copy
  from page load (writing the storage doesn't change the menu), and the player's
  `isLiveLowLatency()` only changes when the stream reloads. So VR reads the storage and
  presses Twitch's own switch (`twitchPage.setLowLatency`): the menu's row for it is the one
  `role="menuitemcheckbox"` in Advanced with no `player-settings-submenu-advanced-*` target
  (Mini Player, Video Stats and Ad Stats have one), which works in every language.
- **"Load more" through the page** (built 2026-11-10, 1.0.25): the directory lists are
  `BrowsePage_Popular` (Live Channels, `streams`), `DirectoryPage_Game` (a category's streams,
  `game.streams`) and `BrowsePage_AllDirectories` (Categories, `directoriesWithTags`: box art in
  `avatarURL`); their nodes carry the same fields as StreamXR's own queries. The list
  component's React props hold `loadMore()` (beside `contentLength`, `pixelThreshold`, found
  by walking the page's React tree from `<main>`): calling it makes Twitch fetch the next page
  with its own token, even while the page isn't on screen (its scroll trigger needs the list's
  end to be seen: unreliable while hidden, as in VR). Addresses: `/directory/all?sort=…`,
  `/directory/all/tags/<tag>`, `/directory/category/<slug>?sort=…`; the language filter isn't
  in the address. The first page is often served from Twitch's cache (no request), so VR keeps
  its own first 30 and adds the page's later pages (by id: the page's order can differ).
- **A channel's Videos and Clips load more the same way** (checked 2026-11-11, 1.0.36):
  `/<login>/videos?filter=archives|highlights|uploads&sort=time` asks
  `FilterableVideoTower_Videos` (`channelOwnerLogin`, `broadcastType`, `videoSort`, `cursor`;
  30 a page; `user.videos`, nodes like StreamXR's own but `resourceRestriction` and no
  `broadcastType`); its list component's props hold `loadMore` beside `channelLogin`,
  `filter`, `sort`. `/<login>/clips?filter=clips&range=24hr|7d|30d|all` asks
  `ClipsCards__User` (`login`, `criteria.filter`: LAST_DAY … ALL_TIME, `cursor`; 20 a page;
  `user.clips`, most viewed first, nodes without the clip's video); its component's props hold
  `loadMore` beside `popularClips` and `canLoadMorePopular`. Checked signed in and out; the
  24-hour list's next page answered "service error" on Twitch's own page (caseoh_, signed in,
  2026-11-11), so that list can stop at its first 30 in VR too.
- **Extensions** (checked 2026-11-11): raw `user(login) { channel { selfInstalledExtensions {
  installation { extension { name } activationConfig { slot anchor state } } } } }`; anchor
  `PANEL`, `VIDEO_OVERLAY` or `COMPONENT`, state `ACTIVE` for those turned on. VR can't run
  them; the About panel names them.
- **A category filtered by a stream tag:** `game.streams(options: { freeformTags: [tag] })`
  works raw (checked 2026-11-11); tag suggestions from `searchFreeformTags(userQuery)`. The
  page's address for it is unknown, so such a list stays at its first 30.
- **The vertical pages through the page** (built 2026-11-10, 1.0.26): moving the page to
  `/directory/gaming` by its address (pushState) doesn't open the vertical in Twitch's app (it
  stays on the last directory tab); clicking the page's own link (`a[href="/directory/irl"]`,
  on `/directory` and the vertical pages) does. The data is `BrowseVerticalDirectory` →
  `verticalDirectory { title subtitle shelfGroups [{ shelves [{ title, content { edges { node
  } } }] }] }` (titles as `fallbackLocalizedTitle` or `localizedTitleTokens`; about 15
  shelves of up to 6: the first of `Game`s, `boxArtURL` 188×250, the rest of `Stream`s with the
  usual fields). A visit served from Twitch's cache makes no request, so VR reads it from the
  page's React tree instead (a component's `props.data.verticalDirectory`): about 1-2 s from a
  channel page.
- **Channel panels' text is Markdown** (checked on mega64podcast, 2026-11-10): `#Heading`,
  `**bold**`, `*italic*`, `+ list items`, `[words](url)`; whitespace-only descriptions are
  common. Most panels have no `title` (the title is in the picture), and many start with a
  `#` heading that serves as one. `EXTENSION` panels have no text (an extension's frame).
- **Twitch's logo** (`a[data-a-target="home-link"] svg`, 40 × 40): a purple body, a white face
  and purple eyes, with hover animations (left out of VR's copy).

Learned while building them (2026-11-10):
- **Chat history needs a signed-in request**: `recentChatMessages` answers "unauthenticated"
  signed out (whatever fields are asked), so signed out the chat starts empty and fills.
- A watch streak's channel has no `login`: `channel { displayName owner { login } }`.
- The player's `PlayerVolumeChanged` didn't fire while the page was muted (it did unmuted in
  the audit): read the volume, don't rely on that event alone.
- A followed live channel in `FollowingLive_CurrentUser` is a user with its `stream` (checked
  2026-11-10, signed in, following four channels). The followed channels' list is the page's
  saved query `ChannelFollows` (`{ limit, order: "DESC" }` → `user { follows { edges { node {
  login displayName profileImageURL self { follower { followedAt } } } } } }`; no total count),
  `FollowedVideos_CurrentUser` answers `currentUser.followedVideos.edges` of videos with their
  `owner`, and raw `currentUser.notifications` adds `thumbnailURL` and `actions { url }`.

## The big picture

- **One data source: Twitch's GraphQL API**, `POST https://gql.twitch.tv/gql`. Every page is
  built from it; there is no `ytInitialData`-style blob in the HTML. StreamXR's page-world
  code can call it directly (same as the page does, CORS allowed from www.twitch.tv; no
  extension host permission for gql.twitch.tv is needed).
- **Raw queries work signed out with only the `Client-Id` header** (the page's public web
  client id, read from the page's `window.clientId`, the same for every visitor; never copied
  into StreamXR's code). Verified for games,
  streams, users, videos, clips, VOD comments, tags, search suggestions. So StreamXR writes
  its **own query text** and never depends on the page's persisted-query hashes (those are
  sha256 ids of the page's own queries and can change with a build). Schema **introspection
  is disabled**; field names below were confirmed by trial.
- **"Load more" pages need the integrity token** (verified 2026-11-10): the first page of
  a list works raw (`streams(first: 30)`, `game { streams(first: 30) }`; `first` is capped at
  30), but **any page after it** (`after: <cursor>`) fails with "failed integrity check",
  signed in or out, raw or as the page's own persisted query. Only the page, which holds the
  token, can load more. **Decided** (the maintainer, 2026-11-10; `design-choices.md`): VR
  **drives the page's own list**: at the end of a VR list, StreamXR opens the matching Twitch
  page in the tab (the stream keeps playing in Twitch's mini player), scrolls its list so
  Twitch loads more with its own token, and reads what the page fetched. **Fallback:** the
  first 30 only (a list with no page of its own, or when that fails). StreamXR never makes,
  copies or reuses the integrity token.
- **How the page handles it:** its GraphQL client sends the stored `Client-Integrity` token
  with every request, and any answer may carry `extensions.challenge.type: "integrity"`; the
  page then fetches a new token (`integrity.fetchNewToken("gql-challenge")`) and resends.
  So Twitch's server decides, per request, what needs the token; it can change any time.
- The page's own requests add `Client-Version`, `Client-Session-Id`, `X-Device-Id` and
  `Client-Integrity` (an anti-bot token). Reads didn't need them. **Follow / Unfollow do need
  the integrity token**, so StreamXR presses the page's own buttons for them ("Signed in"
  below); chat is sent over IRC with the sign-in token.
- **Signed in** (verified 2026-11-10): the `auth-token` cookie (30 characters) **is readable
  from page JS**, and `Authorization: OAuth <auth-token>` with the `Client-Id` signs raw
  queries in (`currentUser { id login displayName }` answers). Never log or store the token.
- **Some signed-in fields refuse raw queries:** `currentUser.follows`, `followedLiveUsers` and
  `followedVideos` answer **"service error"** to StreamXR's own query text (with or without
  arguments), while the page's **persisted query** for the same data (by its hash, same
  headers, no `Client-Integrity`) works. Twitch seems to allow those fields only from its own
  saved queries. So the Following lists use the page's persisted queries (a small table of
  operation names and hashes), and StreamXR must cope with a hash going stale after a
  Twitch build (the server then answers `PersistedQueryNotFound`). Ways to recover it: the
  page's own requests carry the current hash (StreamXR can note it from the page's `fetch`),
  and Twitch's scripts (`assets.twitch.tv/assets/*.js`) hold each operation's full query
  document (e.g. `FollowButton_FollowUser`), though not the hash itself. `followedGames` and
  `viewedVideos` work raw.
- **In-page navigation:** `history.pushState({}, '', path)` then
  `dispatchEvent(new PopStateEvent('popstate'))` moves the React app to any page without a
  reload (verified on directory, category, channel, VOD, clip and search pages).
- **The player keeps playing while you browse:** leaving a channel for the directory turns the
  player into a corner mini player (same `<video>`, still playing). VR can browse Twitch's
  pages through the API anyway, as StreamXR does on YouTube.
- **Images can be drawn in VR (CORS allowed):** `static-cdn.jtvnw.net` box art, live
  previews (`previews-ttv/live_user_<login>-<w>x<h>.jpg`), avatars, VOD and clip thumbnails,
  emotes, badges. **Not:** channel panel images (`panels.twitch.tv`, no CORS: show panels
  as text and links only) and the home page's display-ad video (`m.media-amazon.com`).

## The video and the player

- **Live streams and VODs can be drawn in WebGL.** The `<video>` (inside `.video-ref`) plays
  through Media Source Extensions running in a worker: `src` is empty and `srcObject` is a
  `MediaSourceHandle`. `texImage2D(video)` works with no error and real pixels, a 2D canvas
  isn't tainted, and `requestVideoFrameCallback` exists. `isEncrypted: false` on streams (no
  DRM).
- **Clips can't be drawn.** A clip page plays a plain MP4 from
  `d1ndex63qxojbr.cloudfront.net` (`src` set, no `crossOrigin`); the server sends no CORS, so
  the canvas is tainted (`SecurityError`), and even a `crossOrigin` copy fails to load.
  **Workaround (verified):** a clip knows its VOD and its place in it (`clip { video { id }
  videoOffsetSeconds durationSeconds }`), and `/videos/<id>?t=<seconds>s` opens the VOD there
  (asked 12572 s, landed at 12573 s); all 10 recent clips tried still had their VOD. So VR
  plays a clip as its VOD from that point (and can stop after `durationSeconds`). A clip
  whose VOD has expired or was deleted (`video` null) can't play in VR.
- **Gates before the video plays:**
  - **Content warnings** (verified): a stream with content labels (`stream {
    contentClassificationLabels { id localizedName } }`: `MatureGame`, `SexualThemes`,
    `DebatedSocialIssuesAndPolitics` …; not every label gates) shows
    `[data-a-target="content-classification-gate-overlay"]` ("Just one second… <name>'s
    content is intended for certain audiences. It may contain: Sexual Themes"), the video
    paused behind it, with `…-gate-overlay-start-watching-button` ("Start Watching") and Go
    Home. Pressing it only saves a note in the browser, `localStorage`
    `content-classification-labels-acknowledged` = `{ loggedIn: { <userId>: ["SexualThemes"]
    }, loggedOut: {} }`, and the stream starts. VR shows the same warning with the same two
    choices, and presses the page's button on Start Watching (never on its own).
  - **Restricted streams and VODs:** `stream { restriction { type options } }` (e.g.
    `SUB_ONLY_LIVE` with ALLOW_ALL_TIERS / TIER_2_AND_3 / TIER_3_ONLY;
    `ORGANIZATION_ACCESS_ONLY`), `video { restriction { type } self { isRestricted } }`.
    Refusals in Twitch's script: `GEOBLOCKED`, `UNAUTHORIZED_ENTITLEMENTS`, `VOD_NOT_READY`.
    None of 40 big channels' recent VODs was restricted, so the page's own message for one is
    unseen; VR shows Twitch's reason and offers nothing to get around it.
- **The player API:** Twitch's player core is reachable from the React tree: walk up
  `__reactFiber$…` `.return` from the player's container until a `memoizedProps` holds
  `mediaPlayerInstance` (found 23 levels up from `.video-player`). Its methods (verified on a
  live stream): `play`, `pause`, `getState` ("Playing"), `isPaused`, `getVolume` /
  `setVolume` (0-1), `isMuted` / `setMuted`, `getPosition`, `getDuration` (null live),
  `seekTo` (VODs), `getPlaybackRate` / `setPlaybackRate`, **`getQualities`** (`name`
  "1080p60", `group`, `width`, `height`, `framerate`, `bitrate`), `getQuality`,
  `setQuality`, `isAutoQualityMode` / `setAutoQualityMode`, `getLiveLatency` (about 3 s),
  `isLiveLowLatency`, `getHTMLVideoElement` (the same `<video>`), `isProtected` (false),
  `addEventListener` / `removeEventListener`.
- **The player's events** (`mediaPlayerInstance.addEventListener(name, fn)`; Twitch's player
  is Amazon IVS's, and the names are IVS's; verified 2026-11-10 by triggering each):
  `PlayerStateChanged` (the new state: "Idle", "Ready", "Buffering", "Playing", "Ended"; each
  state is also an event of its own name), `PlayerQualityChanged` (the quality object),
  `PlayerVolumeChanged` (0-1), `PlayerMutedChanged`, `PlayerTimeUpdate` (the position),
  `PlayerBufferUpdate`, `PlayerSeekCompleted`, `PlayerMetadata` (the stream's ID3 tags as
  JSON), `PlayerTextMetadataCue`, `PlayerSessionData`, `PlayerAnalyticsEvent`. Expected from
  IVS, not triggered: `PlayerError`, `PlayerRecoverableError`, `PlayerAudioBlocked`,
  `PlayerPlaybackBlocked`, `PlayerDurationChanged`, `PlayerRebuffering`. Pausing a live
  stream and playing again reloads it (Idle → Ready → Buffering → Playing). The names aren't
  spelled out in Twitch's scripts (the player core runs in a worker), so this list came from
  trying IVS's.
- **When the tab isn't in front** (UNVERIFIED): the browser pane keeps background tabs
  "visible", so this couldn't be tested. In VR the session runs in Twitch's own tab, so it
  stays visible; check in the headset that quality and frame rate hold.
- **Ads** (a pre-roll caught signed in, 2026-11-10, on a big partnered channel): Twitch
  **stitches the ad into the stream**: it plays in the **main `<video>`** (`.video-ref`, the
  same `MediaSourceHandle`, with sound; the player's `getState()` stays "Playing"), so VR
  draws it like the stream. Meanwhile the **stream itself keeps playing muted in a second,
  small video** (`.pbyp-player-instance`, "picture by picture", 640 px wide, over the top of
  the chat column), also drawable. When an ad plays, the page shows
  `[data-a-target="video-ad-label"]` ("Catch <name> right after this ad break; stick around
  to support the stream!") and `[data-a-target="video-ad-countdown"]` ("Ad (0:57)", counting
  down; a break can hold several ads), and the player's buttons read "Pause Ad" / "Unmute
  Ad". The page reports ad progress itself (`ClientSideAdEventHandling_RecordAdEvent`,
  `"stitched": true`, `ad_position`, `total_ads`, `duration`). So VR shows the ad as the page
  does, with the label and countdown, and can show the muted stream small beside it.
  **Stream Display Ads** (the second format, seen on asmongold247, inspected 2026-11-10):
  the stream keeps playing in its own `<video>` but the page shrinks it (CSS) while an ad
  fills the rest of the player. Formats in Twitch's script: `SQUEEZEBACK` (the one seen: the
  stream pushed to one side, the ad on the other), `LOWER_THIRD`, `LEFT_THIRD`, pushdown,
  pause ads (`isPauseAd`), `OUTSTREAM_VERTICAL_VIDEO`, `OUTSTREAM_MIRROR_PBYP_VIDEO`. Its
  frame is always on the page: `[data-test-selector="sda-wrapper"]` (class
  `stream-display-ad__wrapper_squeezeback`, plus `…-hidden` between ads), `sda-container`,
  `sda-transform`, `sda-frame`, and the ad itself in `sda-iframe`, a frame from Amazon's ad
  system (`amazon-adsystem.com`): another site's frame, which VR can't draw. So in VR the
  stream stays full size (VR draws the video itself, not the shrunk page) and the display ad
  isn't shown; VR can show a small "Ad on the page" note while the wrapper isn't hidden.
  Other
  ad queries: `AdRequestHandling`, `AdContextChannelIDQuery`, `VideoAdBanner`,
  `VideoAdRequestDecline`. A home or browse page can also show a display ad
  (`browse-banner-ad-slot`, "Advertisement") and its own video from `m.media-amazon.com`
  (cross-origin: never drawn).
- **Player DOM** (`data-a-target`): `player-controls`, `player-play-pause-button`,
  `player-volume-slider`, `player-settings-button`, `player-fullscreen-button`;
  `.video-player__overlay`. No `player-theatre-mode-button` on the tested build.
- **Playback access:** `PlaybackAccessToken` (`streamPlaybackAccessToken` /
  `videoPlaybackAccessToken`) is the page's own step before playing; StreamXR never calls it
  (it draws what Twitch's player plays: [decision 0002](decisions/0002-site-player-only.md)).

## Twitch's player controls (2026-11-10)

- **Live:** Play / Pause, Mute + volume slider, **Clip**, **Settings**, Theatre Mode,
  Fullscreen, the red **LIVE** badge. No seek bar: a live stream can't be rewound (Twitch's
  scripts hold a DVR "rewind" feature, `DVRRewindUpdatesManager`, not shown on any stream
  checked: an experiment). Pausing and playing again reloads at the live edge.
- **VOD:** the same buttons plus a **seek bar** (time / length, e.g. 03:30:00 / 07:13:47;
  it resumed where this account last stopped: `video.self.viewingHistory.position`) with
  **chapter marks** and a **Chapter Select** button (the category changes), and an "Includes
  Paid Promotion" badge.
- **Settings menu:** Quality (Auto, "1080p60 (Source)", 720p60, 480p, 360p, 160p); **Speed**
  (VODs only: 0.25×, 0.5×, 0.75×, 1×, 1.25×, 1.5×, 1.75×, 2×); Closed Captions (only when the
  channel sends them: "Not available for this channel" otherwise); **Advanced**: Low Latency
  (on by default), Mini Player, Video Stats, Ad Stats; Report Playback Issue; Popout Player;
  Always Show Events; Copy Video URL at <time> (VODs); View Keyboard Shortcuts.
- Captions, when a channel has them, come through the player (`PlayerTextCue`; the page's
  `closedCaptionsAvailable` / `toggleClosedCaptions`); no channel with captions found yet.

## Control panel plan (approved by the maintainer, 2026-11-10; design-choices.md)

What each Twitch control becomes in StreamXR's controls panel (`panel-ui.js`; the provider
interface in ARCHITECTURE.md, "The provider"). "Shell" = a control the panel already has,
filled from the provider's `actions` / `state()`; "extra" = a site button (`extras`); "Twitch
settings" = the site's Settings popup (as YouTube's `settings` panel).

| Twitch control | In VR | How |
|---|---|---|
| Play / Pause | Shell: Play / Pause | `toggle` → `mediaPlayerInstance.play()` / `pause()`. Live: resuming reloads at the live edge (Twitch's own behavior). |
| −10 s / +10 s, the stick | Shell (VODs); greyed on live | `seekBy` → `seekTo(getPosition() ± 10)`. Live has no rewind: `live: { atHead: true, dvr: false }`, as YouTube's non-DVR live streams. |
| Seek bar | Shell (VODs), LIVE label on live | `time` / `duration` from the player; `buffered` from the `<video>`; `chapters` from the VOD's `GAME_CHANGE` moments (title = the category); the **preview** from the VOD's storyboard (`seekPreviewsURL`: 5-column tiles, drawable). No heatmap. |
| Quality | Shell: Quality | `quality.levels` = Auto + `getQualities()` (labels as Twitch's, "1080p60 (Source)"); `setQuality` → `setQuality(q)` or `setAutoQualityMode(true)`; follows `PlayerQualityChanged`. |
| Speed | Shell: Speed (VODs); **greyed on live** | `speeds` 0.25-2×; `setSpeed` → `setPlaybackRate`. Live can't change speed: needs a **shell change**, the Speed button greyed when `speeds` is empty (today it always shows; barebones mode needs the same option). |
| Volume / Mute | Shell: Volume | `setVolume` / `setMuted` → the player's; follows `PlayerVolumeChanged` / `PlayerMutedChanged`. |
| (Format, Recenter, Exit) | Shell, unchanged | Twitch streams are flat: Cinema by default; the format menu stays for side-by-side 3D streams. |
| LIVE badge, viewers, uptime | Title + info line | `title` = the stream title; info: category · "12.3K watching" (live-update `viewcount`) · "Live for 2h 13m" (`stream.createdAt`). VOD: views · date · the category. |
| Channel (avatar, name) | Shell: creator button | `creator { name, badge (partner check), stats: "920K followers" }`; opens the channel panel. |
| Follow | Action pill (primary) | Presses the page's own Follow / Unfollow (+ "Yes, unfollow"); state from `self.follower`. |
| Ads | Shell: ad progress | `ad()` from `video-ad-countdown` ("Ad (0:57)") and the page's ad events (`ad_position`, `total_ads`): `{ position, duration, remaining, pod, skippable: false }`. Not skippable. Later: the muted stream Twitch shows small during ads ("picture by picture") could float beside the screen (a new generic slot; not now). |
| Content warning, restrictions, offline | Shell: `playable: false` + `poster()` | The warning's text with **Start Watching** (presses the page's button) and Go Home; a restriction's reason; offline: the channel's offline banner as the poster, and a "Watch the latest video" choice. |
| A clip | Only the clip, from its VOD, by itself (the maintainer, 2026-11-10) | A clip's own video can't be drawn, so a clip page opened in VR moves to the clip's VOD at its moment on its own (once per clip; "Play the clip" for a clip page opened again), and the controls panel shows **only the clip**: its title, "A clip from: <VOD title>", a seek bar from 0 to the clip's length (seeking and the stick kept inside it), a pause at its end ("End of the clip: Play watches it again") and Play there replays it. A VOD that opens elsewhere (where the account last stopped) is moved to the clip's start. Leaving that VOD ends clip mode. A clip whose VOD is gone shows its picture and says so. |
| Closed Captions | Extra (left): Captions | Only when the channel sends them; lines drawn by the shell's captions overlay (`lines()`), as YouTube's. Unchecked: no channel with captions found yet. |
| Chapter Select | The seek bar's chapters | Already on the bar (and its preview); no separate button. |
| Channel points | Extra (right): Points, signed in | Your balance as its label; a menu with the rewards (read only) and **Claim bonus** when the chest is up (presses the page's button: needs your OK to test). |
| Low Latency | Twitch settings | A switch → `setLiveLowLatencyEnabled`. |
| Clip | **Left out** for now | Making a clip opens Twitch's clip editor (a write, its own UI); later if wanted. |
| Theatre Mode, Fullscreen, Popout, Mini Player | Left out | VR replaces them. |
| Video Stats, Ad Stats | Left out | Technical overlays; could join Twitch settings later. |
| Report Playback Issue, Keyboard Shortcuts, Always Show Events, Copy Video URL | Left out | Desktop-only or no use in VR. |
| Subscribe, Gift a Sub | Left out | Purchases happen on Twitch's site, not in VR (as YouTube's Join). |

Shell changes this needs (generic options, no Twitch in the shell): **Speed greyed when a
provider offers no speeds** (also for barebones mode). Later and optional: a slot for a
second, small video beside the screen during ads.

## More features and whether they work in VR (audited 2026-11-10, signed in)

| Feature | What Twitch does | Data (verified unless noted) | In VR |
|---|---|---|---|
| **Raids** (being moved along) | When the channel you watch raids another, a banner counts down ("Raiding <name> with N viewers") with **Leave Raid**; at the end the page takes you to the target channel. | Live topic `raid.<channelId>`: `raid_update_v2` (`raid { id target_login target_display_name viewer_count remaining_duration_seconds … }`), `raid_go_v2`, `raid_cancel_v2`. Leaving: the page's `LeaveRaid(raidID)` (a write), remembered in the browser. The receiving side is the `USERNOTICE` `raid` (above). | **Works.** VR shows the banner with the countdown and Leave Raid (Twitch's own button); when Twitch's page moves to the new channel, VR follows like any in-page navigation (new stream, chat, About). |
| **Blocked users** | Messages from people you blocked are hidden. | Raw `currentUser { blockedUsers { id login displayName } }` (the test account has none). | **Works.** VR chat hides their messages (by `user-id`); read once per session and when you block from a user card (blocking itself stays Twitch's). |
| **Emote picker** | A grid of the emotes you can use, by set. | Raw `channel(id) { self { availableEmoteSetsPaginated(pageLimit: 350) { edges { node { id owner { displayName } emotes { id token type assetType } } } } } }` (the page's `AvailableEmotesForChannelPaginated`; the test account: 266 globals and smileys; subscriber and follower emotes join when you sub or follow). The channel's locked emotes: `subscriptionProducts { emotes }`. | **Works.** An emote button beside the chat field opens a grid (recent, the channel's, global); a tap adds the emote's word to the message, so emote-only messages need no keyboard. Twitch's recent list is in `localStorage` `twilight.emote_picker_history`. |
| **Drops** | Rewards for watching streams of a game ("DropsEnabled"); progress builds while you watch. **Tested 2026-11-10:** a 30-minute Twitch-badge drop ("Pentakill Chat Badge", League of Legends, on thebausffs) counted only while that game's stream played (the WoW drop stayed at 26 / 240 meanwhile) and was **granted by itself** at 30 minutes: no Claim step, the reward in `inventory { gameEventDrops { name imageURL lastAwardedAt isConnected } }` ("Pentakill Fan"), and a notification of type `quests_viewer_reward_campaign_earned_badge` ("You've earned the "Pentakill Fan" badge!…"). In-game rewards (items needing a linked game account) are the ones with a Claim button: untested (the shortest needs 30 minutes and a game account). Some campaigns need 0 minutes but a sub (`requiredSubs`). | Raw `currentUser { inventory { dropCampaignsInProgress { name game endAt timeBasedDrops { name requiredMinutesWatched self { currentMinutesWatched isClaimed } benefitEdges { benefit { name imageAssetURL } } } } } }`; the channel's campaigns `channel(name) { viewerDropCampaigns { name game endAt } }`. **The test account earned 15 of 240 minutes** toward a WoW drop just by the page playing today. Claiming: the page's `DropsPrivateCallout_Claim` (a write; likely integrity). | **Works** for progress (counts while Twitch's player plays, as points do): shown on the Points menu or About ("Drop: 15 / 240 min"). Claiming through Twitch's own button when its callout shows (to test with your OK); the inventory page stays Twitch's. |
| **Extensions** | Interactive add-ons by other developers: panels under the stream, small components on the video (Sound Alerts…), full overlays over it. 8 of the top 30 streams had one active. | Raw `channel { selfInstalledExtensions { installation { extension { name } activationConfig { slot state } } } }` (slots `extension-panel-*`, `extension-component-*`, `extension-overlay-1`). They run in frames from `ext-twitch.tv`, another site. | **Doesn't work.** VR can't draw or use another site's frame (like panel images and display ads). VR can list them ("This stream uses Sound Alerts: not available in VR"). Many are Bits-powered, which is left out anyway. |
| **Stream Together** (collaborations) | Several streamers live together, each on their own stream (and often a shared chat); the page shows the partners and lets you switch. | Raw `collaborationGroupByChannel(channelID) { id collaborators { user { login displayName stream { viewersCount } } } }` (seen: Caedrel + Sykorix). The shared chat: IRC `source-room-id` (above). Guest Star guests are mixed into the host's own video, so they need nothing. Max 15 aliased fields per request. | **Works.** The partners as small cards in About (and the chat's header for a shared chat); picking one opens their stream. |
| **Notifications** | The bell: a followed channel went live, and others. | Raw `currentUser { notifications(first) { edges { node { id type body createdAt isRead } } } }` (empty for the test account); live topic `onsite-notifications.<userId>` (subscribes; the `-v1` name is refused). | **Works** (read): a small "X is live" note in VR with an Open button; the list in the Following panel. Changing notification settings stays Twitch's. |
| **Whispers** | Private messages between users. | Raw `currentUser { whisperThreads(first) { edges { node { id unreadMessagesCount participants { login } } } } }` (empty); live topic `whispers.<userId>` (subscribes). Sending: the page's own whisper box (its request lives in a script not loaded yet; likely integrity, and Twitch limits whispers to verified accounts). | **Partly.** Reading works (a note when one arrives, the thread on demand). Sending would need Twitch's own whisper box and the keyboard: left out for now. |

Recommended for the plan: raids (step 2, with the provider), blocked users (step 3, chat),
the emote picker (step 3, chat), drops progress (step 7, with Points), Stream Together (step
4, About), notifications (step 6, Following), whispers read-only (later). Extensions: only
the "not available in VR" line.

## Panels plan (approved by the maintainer, 2026-11-10; design-choices.md)

How the audit becomes Twitch's VR panels, built from the shell's five styles (ARCHITECTURE.md,
"The five styles") and registered like YouTube's (`panels.js`). Placement follows YouTube's:
the video's details on the left, chat and "what's next" on the right, search on top, settings
from the pill.

| Panel (id) | Style, size, zone | Shown when | What's in it |
|---|---|---|---|
| **About** (`about`) | Info, wide, left, **default** | Always | Tabs: **Stream** (the title, category, freeform tags, content labels, started / "Live for 2h", viewers; on a VOD: views, date, length, chapters as rows that jump there) and **Channel** (the channel's description, social links, team, goals with progress, the schedule, panels' titles and text, image-only panels as their links); **Stream Together** partners as small cards (picking one opens their stream); a line naming the stream's extensions as "not available in VR". |
| **Channel** (`channel`) | Profile, tall, left | Always | Banner, avatar, name + partner badge, "920K followers", **Follow** (Twitch's own button); tabs **Home** (a featured card: live now or the latest video; shelves), **Videos** (pills: Past broadcasts / Highlights / Uploads, sort Recent / Popular), **Clips** (pills: 24h / 7 days / 30 days / All; a clip plays as its VOD), **Schedule** and **About** (`page`: text + facts). Opens for another channel from the creator button or a card's channel. |
| **Chat** (`chat`) | Info (its `chat` content), tall, right, **default** while live or on a VOD with replay | Live, or a past broadcast / highlight | Live: the 50-message history, then IRC; badges, emotes, cheers (cheer images), `/me`, replies ("Replying to @name: …" above), first-time chatters; subs, gifts, raids, announcements, streaks as **cards**; timeouts / deletions hide messages ("message deleted by a moderator"); mode changes as notices; the **pinned message** as the banner; the field (signed in) with Send, **Reply** on a pointed-at message, the **Commands** popup and the **emote picker** (recent, the channel's, global; a tap adds the emote); refusals (`NOTICE`) shown; messages from your **blocked users** hidden; a **raid** in progress as a card with its countdown and **Leave Raid** (Twitch's button), VR following Twitch's page to the new channel at the end. VOD: the replay, read-only, each message's time a "jump here" button. |
| **More like this** (`recs`) | Queue, wide, right | Always | Live: "<channel> Viewers Also Watch" and the same category's live streams. VOD: the channel's other videos (resume position on each). |
| **Browse** (`browse`) | Catalog, wide, right | Always | Tabs **Categories** (box art; tag pills from the 41 category tags; opening one shows its live channels with sort pills: Recommended / Viewers ↓ / Viewers ↑ / Recently started, a language choice, a tag search), **Live Channels**, and **Games / IRL / Music / Creative / Esports** (the vertical pages, loaded through Twitch's page). "Load more" through Twitch's page (decided). |
| **Following** (`following`) | Catalog, wide, right | Signed in | Tabs Live, Videos, Categories, Channels (the page's persisted queries; a stale hash re-learned from the page), and **Notifications** (the bell's list). A followed channel going live shows a small "X is live" note in VR with an Open button. |
| **Search** (`search`) | Catalog, wide, top | Always | Suggestions while typing (channels with a live dot, categories), then results: channels, categories, videos. |
| **Settings** (`settings`) | Options, settings, the pill | Always | Twitch's tabs first: **Playback** (Low Latency) and **Chat** (see "Chat settings in VR" below); then the shell's own tabs. The color themes ("Twitch" first, "Material 3") appear in the shell's Appearance tab, as YouTube's do. |
| **Points** (a menu, not a panel) | The controls panel's Points extra | Signed in | Balance, your watch streak, **drops progress** for this stream's game ("15 / 240 min", the reward's picture; Claim through Twitch's own button when it offers one: to test with your OK), the channel's rewards (read-only), **Claim bonus** when the chest is up (Twitch's button; to test with your OK). |

**Chat settings in VR (approved by the maintainer, 2026-11-10; design-choices.md):** a **Chat** tab
in Settings (the Options style's rows, scrolling: no shell change), in this order:

| Row | Control | Saved in |
|---|---|---|
| Hide filtered messages ("Twitch's chat filters, in every channel") | switch | Twitch's `chatSettings.viewerChatFilterEnabled` |
| Discrimination / Sexually explicit / Harassment / Profanity | four switches, faded while the first is off | `viewerChatFilterSettings` I / S / A / P (VR hides messages whose `flags` carry them) |
| Replies | stepper: Expanded / Minimum | `repliesAppearancePreference` |
| Timestamps | switch | `showTimestamps` |
| Readable name colors | switch | StreamXR's own storage, starting from Twitch's (an account setting, the page's `SyncedSettingsReadableChatColors`: changing Twitch's would be an account write) |
| Animated emotes and cheers | switch | `emoteAnimationsEnabled` |
| GIFs in chat; Animate GIFs | two switches | `gifsEnabled`, `gifAnimationsEnabled` |
| Message effects (animated messages) | switch | `chatSettings.enableMessageEffects` |
| Leaderboard line above chat | switch | StreamXR's own storage |
| Chat text size | stepper (Twitch's sizes) | `fontSizePreference` |

VR starts from Twitch's own values and saves changes back to the same keys, so Twitch's page
shows them the next time it loads (and VR applies them at once). Left out: Pause Chat (VR
chat pauses while you scroll), Screen Reader Auto Announce, Celebrations (Twitch draws them
over its own player, not in the video), Hide Chat and Popout Chat (VR's own panel controls),
Emote Attribution, View Chat Rules (shown before your first message instead). Optional,
later: a gear in the Chat panel's header that opens this tab (a generic header button: a
shell change).

**Before the video plays** (not a panel): the content warning (its text, **Start Watching** /
Go Home), a restriction's reason, or the offline screen (the channel's offline banner, the
last stream, **Watch the latest video**) show on the screen through `playable: false` and the
poster.

**Shell changes this needs:** the verified list is "Shell changes: compatibility analysis"
below (it replaces the first draft of five).

**Build order** (each step handed over for headset testing):
0. **Shell changes, proven on YouTube first** (decided): before a Twitch step uses a shell
   change, that change ships on its own, YouTube's panels are hash-checked and tested in the
   headset (unchanged, or using it: the emoji button S7, and later live chat polls S4). For
   the first release, in this order: S14 (controls; YouTube's no-DVR lives change as
   approved), S1 (chat cache), S7 (emoji button, YouTube uses it), S2 and S3 (chat replies and
   card buttons), S10 and S11 (cards and Catalog chips), then S12 and S13 when their steps
   come. Each can be built while the Twitch data modules are worked on, since they don't
   touch each other.
1. (**Done** 2026-11-10: "The site modules" above.) **Data modules** (`twitch-data.js`, `-player.js`, `-page.js`, `-chat.js`, `-browse.js`,
   `-channel.js`), checked in the browser.
2. (**Written** 2026-11-10, 1.0.7, to test in the headset: `page/provider/`, `ui/`, `home/`.)
   **The provider and the controls panel** (the approved plan): watching a live stream or a
   VOD in VR, ads, the warning / offline screens (S15's no-change route), the controls a
   live stream can't use (S14), following a **raid** to the new channel. Early headset check:
   quality, frame rate and points while the page counts as hidden.
3. (**Reading done** 2026-11-10, 1.0.13, works in the headset; **writing done** 1.0.14-1.0.17, works in the headset (raids, deletions and blocked users not seen yet):
   `provider/chat.js`.) **Chat**: reading first (history, IRC, cards, deletions and the cache fix S1, the pinned
   banner, blocked users hidden, the raid card S3), then sending, replies (S2), the Commands
   popup and the emote button (S7).
4. (**Written** 2026-11-10, 1.0.18, to test: `provider/about.js`, `provider/channel.js`.) **About** (with Stream Together partners, S12) and **Channel**.
5. (**Written** 2026-11-10, 1.0.22, to test, each list its first 30: "load more" and the vertical pages
   still to do.) **Browse** and **Search** (box-art cards and the sort / language chips: S10, S11; "load
   more" through the page).
6. (**More like this written** 2026-11-10, 1.0.27, to test.) **More like this**, **Following** (with notifications; the "X is live" note through an
   extra's teaser until S16), **Settings**.
7. (**Points works** in the headset, 1.0.31; **the cards written** 2026-11-10, 1.0.32, to test.) Polls, predictions, hype trains and goals in chat (S4); the **Points** menu with drops
   progress (S13). Later: whispers read-only, S5, S6, S8, S9, S16, S17.
8. The permission decision, then the release.

**First release ("Twitch support") = steps 1-6**; step 7 can follow in an update. Each panel's
items get a backlog file like YouTube's (`docs/features/twitch-*.md`) when its step starts.

## Shell changes: compatibility analysis (2026-11-10)

Each change the Twitch plan needs, checked against the shell's code (`src/core/`,
`src/streamxr/`; three read-only reviews of the chat / Info styles, the card styles and menus,
and the session / screen / controls), for: what exists, the smallest **generic** change, the
risk to **YouTube**, and use to **future sites** (barebones mode, Jellyfin / Plex, Spotify,
BrowseXR). The shell has two consumers today, YouTube and StreamXR Home's Test VR
(`home-provider.js`); both must keep working.

### Decided by the maintainer (2026-11-10)
- **Each shell change ships and is tested on YouTube first:** a shell change is built on its
  own, checked with before / after canvas hashes on every YouTube panel it touches, released
  and tested in the headset on YouTube, **before** any Twitch code uses it.
- **YouTube adopts two of the new pieces:** the emoji button (S7) and live chat polls (S4,
  after a YouTube audit of its live chat polls): both in docs/features/video-page.md.
- **S14's ±10 s / stick part** applies to every site (design-choices.md).
- YouTube doesn't adopt (for now): timestamps (S6), the Top fans strip (S5), animated images
  (S8), the screen card (S15), floating notes (S16).

### Rules every change follows
1. **Optional and off when absent:** a new model field, flag or option changes nothing for a
   provider that doesn't set it (today's drawing, sizes, hit areas and redraw keys exactly).
2. **Generic names:** no Twitch word in the shell (`context`, `actions`, `pinned`, `strip`,
   `gate`, `notes`, never `raid`, `prediction`, `channelPoints`). The site turns its data into
   these shapes.
3. **Refactors keep pixels:** moving drawing code (e.g. the poll bars out of Profile) is
   checked by comparing canvas hashes before and after from the same mock data (AGENTS.md,
   "How to work"), for YouTube's community polls, chat, menus and cards.
4. **Redraw keys:** anything new a panel shows goes into its key (ARCHITECTURE, Gotchas), and
   per-frame keys (countdowns, moving bars, GIFs) only while that content is on screen, so
   YouTube's panels stay idle.
5. **Hit areas:** new regions are added in an order that doesn't steal existing ones (the
   chat's "jump to newest" button, `kit.regionAt` takes the first match and enlarges small
   targets to 72 px).
6. **No timers in VR:** waits use `ns.frameClock` (the page can be "hidden" in the headset).
7. **Interface docs** (the comments at the top of `provider.js`, `panel-ui.js`, `vr-panel.js`,
   each style's header, ARCHITECTURE.md) are updated with every new field.

### The changes

| # | Change | Today | Generic change (where) | Risk to YouTube | Future sites |
|---|---|---|---|---|---|
| S1 (**done in 1.0.2**, works in the headset on YouTube, 2026-11-10) | **Chat items that change** (a deleted message's placeholder, a live card) | `chat.js` caches each message's layout by width + id and never checks the content, so a changed item draws stale text at a stale height. | Re-check the cache on the item's `runs` (by reference) or an optional `rev`. Not on object identity: the pinned banner is a new object every frame and would be re-laid each time. | None (YouTube's items keep their `runs`); a prerequisite for S2-S4 and deletions. | Any chat with moderation. |
| S2 (**done in 1.0.5**; YouTube unchanged in the headset) | **Replies in chat:** a "Replying to @name: …" line above a message, a Reply button on a pointed-at message, the field in "Replying to" mode | The Comments thread has the field mode (`input.context`, control `unreply`); chat has neither the line nor row actions, and chat rows have no hit areas. | `item.context: { label }` (one small grey line, part of the cached layout); `item.actions: [{ id, icon, label }]` drawn on hover, ids `<action>:<item id>`, regions only for items that have actions, pushed after "jump to newest"; the thread's context row shared by the chat's field (same `input.context` / `unreply`). | None if regions exist only for items with actions; keep the thread's `unreply` meaning identical. | Kick, Discord-like chats, YouTube live replies if it ever gets them. |
| S3 (**done in 1.0.5**; YouTube unchanged in the headset) | **Chat cards with a button or progress** (a raid's Leave Raid and countdown) | Cards: `{ color, onColor, title, header, sticker }`, no regions. | `card.button: { id, label, enabled }` (id `cardbtn:<item id>`), `card.progress` (0..1, a thin bar); countdowns as provider text in `card.header`, not a shell clock. | None (YouTube sets neither). | Giveaways, timed events. |
| S4 (**done in 1.0.32**: `kit.choiceBars`, the chat content's `pinned` cards; Profile's poll and the chat without cards checked pixel-identical) | **Live polls, predictions, hype trains, goals** above the chat | Profile draws a poll with result bars inline (`profile.js:402-423`); chat has nothing like it. | Move the bar drawing to `kit.choiceBars(...)` (pixel-identical for Profile, checked by canvas hash) and add an optional **pinned cards** area above the chat list: `pinned: [{ id, title, subtitle, bars \| progress, level, button }]`, using the bars. | Low: the Profile poll moves (hash check); the list's top moves only while pinned cards exist. | Polls and goals are common (YouTube posts, Kick). |
| S5 (**done in 1.0.35**: the chat content's `strip`, chat.js drawStrip; the chat without it checked pixel-identical) | **A one-line strip above the chat** (the leaderboard) | None (one banner only). | `strip: { items: [{ image, text, rank }] }` above the banner; rotating is the site's job. | None when absent. | YouTube's Top fans could use it. |
| S6 (**done in 1.0.29 without a shell change**: the time as a see-through `rank` pill before the name) | **Timestamps in chat** | None. | `item.time` (text the provider formats), drawn grey before the name; or a style option. | None. | Any chat; YouTube replays have times. |
| S7 (**done in 1.0.3**, works in the headset on YouTube's live chat; 1.0.4 adds the stick turning the emoji pages and the field tap going back to letters, both working) | **Emote picker** | The VR keyboard already shows a panel's own pictures first on its emoji pages (`typeInto(true, { emojis })`, used by YouTube's chat). | **No new grid popup** (the first draft's idea is dropped): an optional emoji button beside the chat field (`input.emojiButton`) that opens the keyboard on its emoji page (`typeInto` option `page: 'emoji'`). | None if optional. | YouTube could use the button too. |
| S8 (**done in 1.0.59, limited**: `anim-images.js` decodes a run's `anim` with ImageDecoder, the chat redraws at a capped frame rate through a style's `frameTick`; Twitch's settings switch it) | **Animated emotes, cheers, GIFs** | Images are drawn once per redraw; a GIF shows a frozen frame; nothing uses `ImageDecoder`. | **First release: still images** (Twitch's static emote URLs, Giphy's `giphy_s.gif`): no change. Later: an animated path in `kit.image` (decoded frames) that redraws only while an animated image is visible. | None for still images; later, a per-frame redraw cost only while animating. | Animated emotes everywhere. |
| S9 (**done in 1.0.45**: Info's `headerButtons`, 'head:<id>'; Twitch's chat gear opens Settings → Chat) | **A header button** (e.g. a gear opening chat settings) | Only the chat's fans pill at the tabs' right. | `headerButtons: [{ id, icon }]` at the tab row's right (ids `head:<id>`), tabs shortened to fit. | None when absent. | Any panel. Optional (the Settings tab works without it). |
| S10 (**done in 1.0.6**; YouTube unchanged in the headset) | **Box-art cards (3:4)** and **sort / language beside the tag pills** | Shapes are names only (16:9, `square`, `tall` 9:16); Catalog shows one filter row (tabs, then a field or pills or a note) and has no `rectOf` (no dropdowns). | A `portrait` shape (or a numeric `aspect`) in `grid.js` and `queue.js` (4 columns × 2 rows at 900 px), reached through `perPageFor`; `rectOf` on Catalog; optional right-aligned `choices` chips on the **same** pill row that open dropdowns. **No second filter row**: it would change every wide panel's height (`WIDE_H`). | Low if additive; YouTube controllers that keep a fixed `perPage` must not get the new shape. | Posters, box art, book covers; any catalog with sorting. |
| S11 (**done in 1.0.6**; YouTube unchanged in the headset) | **Live-stream cards:** a small avatar by the title, tags as small pills | Cards have flags (LIVE: a red one needs no change, colors from `theme.custom`), a corner text (viewers), grey lines; no avatar, no pills. | Optional `card.avatar` and `line.pills`, today's layout kept when absent. Profile's grid reserves one grey line: a second one would overflow there. | None when absent. | Any live or creator site. |
| S12 (**done in 1.0.18** as `people` tiles after Info's text; YouTube's Description checked pixel-identical) | **Small channel cards inside About** (Stream Together partners) | Info's `text` and `rows` have no pictures. | Optional `cards` (or `people: [{ avatar, name, line }]`) after the text in Info's `text` content, part of its layout key. | None when absent. | Cast, teams, linked channels. |
| S13 (**done in 1.0.31**: `kind: 'header'`, `inert`, `trailing`, `progress`, `thumb` / `thumbShape`; YouTube's menus checked pixel-identical) | **The Points menu:** a balance header, costs, a drops progress bar, small pictures | Menu items: text with a subtitle, on, disabled, leading icons, one 16:9 picture mode for the whole list. | Optional item fields: `kind: 'header'`, `trailing` (a cost), `progress` (0..1), a per-item small picture (`imageShape: 'round' \| 'square'`) that doesn't switch the list into picture mode. | Moderate: Captions, Save, Info cards and Quality / Speed menus share the drawing; with no new field present, rows must stay identical (hash check). | Rewards, account menus. |
| S14 (**done in 1.0.1**, works in the headset on YouTube, 2026-11-10) | **Controls a provider can't offer** (Speed on live; ±10 s and the stick without DVR) | Speed, Quality and Volume always shown; an empty speed list shows an empty menu; the ±10 s buttons and the stick seek even on a live stream without DVR (only the seek bar is disabled); several actions are called without checking they exist. | Pass `speeds` to the panel; grey Speed when ≤ 1 speed, Quality / Volume only when the provider says `null` (not on YouTube's empty "loading" list); grey ±10 s and skip the stick when `live && !live.dvr`; guard optional actions. | Speed / Quality / Volume: none. **±10 s and the stick: a visible change for YouTube live streams without DVR** (they look active today but can't seek): an improvement, **approved by the maintainer, 2026-11-10**. | Every live-only site, barebones mode. |
| S15 (**deferred** by the maintainer, 2026-11-16: low value, high cost; the controls panel already carries these screens' message and buttons) | **A screen that won't play** (content warning, restriction, offline) | `poster()` draws a picture that can't be pointed at; the modal dialog exists (title, text, two buttons). | **First release, no shell change:** the warning in the info line (the error color, as YouTube's blocked videos), its choices as `nowPlaying.actions` pills (Start Watching, Go Home, Watch the latest video), the picture via `poster()`. Later, optional: a clickable `gate: { title, text, actions }` card at the screen. | None. | YouTube's age and members-only screens could use the later card. |
| S16 (**done in 1.0.41**: `notes` in the state, `note-ui.js`, `actions.note(id)`; the "X is live" note uses it) | **Floating notes** ("X is live", "Ad on the page", a whisper) | No toast; the closest is an extra button's teaser card (hidden during ads). | A generic `notes: [{ id, icon, text, action }]` in the provider's state, drawn by the controls panel's module (`core/page/vr-panel/`), outside the auto-hide unless it asks to reveal, clicks as `note:<id>`, timed with `frameClock`. Until then, a site can use the teaser. | None when absent; must not join the dialog's hit logic or block auto-hide. | High: alerts, errors, messages. |
| S17 (**deferred** by the maintainer, 2026-11-16: very high cost and risk in the renderer, appears only for some ads) | **The muted stream beside the screen during ads** | One video source and one video texture. | Later, optional: `inset() -> <video>` with its own source and a small textured quad by the screen. | None while unused; GPU cost when used. | Picture-in-picture, multi-view. |
| S18 (**done in 1.0.13**, added in step 3; YouTube's chat checked pixel-identical) | **Chat rows without a picture** (Twitch's chat has none) | Every chat row, card and the banner draws a round picture. | `item.avatar: false`: no picture column, the message from the row's left, the row as tall as its lines (`chat.js`). | None (YouTube always gives a picture). | Any chat without avatars (Kick's, IRC-style chats). |
| S19 (**done in 1.0.14**, added in step 3; YouTube's chat field checked pixel-identical) | **A site's own buttons beside the chat field** (Twitch's "!" Commands) | Only the emoji button. | `input.buttons: [{ id, icon | text }]`: round tonal buttons before the emoji button, ids `fieldbtn:<id>` (a panel menu can open over one: `host.openMenu('fieldbtn:<id>')`). | None (YouTube gives none). | Any chat's extras (a poll, a GIF picker). |

**Needs no shell change** (checked): Twitch's ads (`{ position, duration, remaining, pod,
skippable: false }` fits: the ad bar, the countdown, no Skip; `pod` as words like "1 of 2"),
following a raid (`provider.onNavigate` and the per-frame video follow already handle another
channel loading in the page), Settings tabs (any number of rows, scrolling), the Twitch color
themes (the Appearance tab), drawing Twitch's live / VOD video.

**First release needs:** S1, S2, S3, S10, S11, S14 (all of it: the ±10 s / stick part was
approved), plus S7's button and S12 and S13 when their steps come; S15 uses the no-change route.
**Later:** S4 (step 7), S5, S6, S8, S9, S16, S17, S15's card.

**Also for the Twitch provider** (not the shell): provide every action the shell calls
(`setQuality`, `setSpeed`, `setVolume`, `setMuted`, `skipAd`, `previousVideo`, `nextVideo`,
`seekBy`, `seekTo`) or rely on S14's guards; a Settings tab id that doesn't clash with the
shell's (`cinema`, `appearance`, `fade` …); register only `www.twitch.tv` in `sites.js`
(exact hosts; `m.twitch.tv` is the phone site).

**A risk outside the shell:** in the headset Chrome can treat the page as hidden
(ARCHITECTURE, Gotchas). Twitch's player may lower its quality or slow down for a hidden tab
(its ad events report `tab_in_view`), which the desktop audit couldn't test: check quality,
frame rate and points earning in the headset early (build step 2).

## The home page (`/`)

- **Featured carousel:** `featuredStreams(first: 8, language: "en")` → `stream { broadcaster
  { login displayName } viewersCount game { displayName } }`, `isSponsored`, `priorityLevel`.
  The carousel autoplays one of them in a small player.
- **Shelves** (page query `Shelves`, `limit: 3` at first, more as you scroll): each shelf has
  a `title` (`fallbackLocalizedTitle`: "Live on Twitch", "Recommended categories", a
  collection like "Just Chatting & IRL Streams") and `content.edges[].node` of `Stream` or
  `Game`. A stream node: `id`, `title` (in `broadcaster.broadcastSettings.title`),
  `viewersCount`, `previewImageURL`, `broadcaster { login displayName profileImageURL
  primaryColorHex roles { isPartner } }`, `game { displayName categorySlug boxArtURL
  gameTags }`, `freeformTags { name }`, `contentClassificationLabels { id }` (e.g.
  "MatureGame"), `width` / `height`, `type: "live"`.
- **Left menu** (`SideNav`): "Live Channels" (recommended, signed out); signed in it adds
  Followed Channels (UNVERIFIED).
- A display ad may play in its own `<video>` from `m.media-amazon.com` (cross-origin, never
  the stream).

## Browse: the directory (`/directory`)

- **Tabs:** Categories (`/directory`) and Live Channels (`/directory/all`), plus vertical
  pages: Games (`/directory/gaming`), IRL, Music & DJs (`/directory/music`), Creative,
  Esports. An event card can lead the list (e.g. `/directory/event/shopping-2026`).
- **Categories:** `games(first: 30, after: cursor, options: { sort: VIEWER_COUNT, tags:
  [tagId…] })` → `edges { cursor node { id slug displayName viewersCount
  boxArtURL(width: 285, height: 380) tags(tagType: CONTENT) { id localizedName } } }`,
  `pageInfo { hasNextPage }`. (The page's own query, `BrowsePage_AllDirectories`, calls the
  same list `directoriesWithTags` with `sort: RELEVANCE`, "Recommended For You".)
- **Live Channels:** `streams(first: 30, options: { sort, freeformTags, broadcasterLanguages
  })`, the same stream fields as above (page query `BrowsePage_Popular`).
- **Vertical pages** (`BrowseVerticalDirectory` with the vertical's id): a title, a subtitle
  and up to ~20 shelves, the first often of categories, the rest of streams (each vertical
  has a fixed id the page sends; not needed, since these pages load through the page).
  Shelves seen: Games (Recommended Games, Action, MOBA and Strategy, Shooter, MMORPGs,
  Horror …), IRL (Just Chatting, ASMR, Podcasts, Chess, Science …), Music (DJs, Singing,
  Techno, Guitar …), Creative (Art, Co-Working, Makers, Coding …), Esports (Pro Players, LoL,
  CS, Valorant …). **Only Twitch's own page gets them** (2026-11-10): raw
  `verticalDirectory(id)` and the page's persisted query both answer "service error" without
  the page's integrity token, signed in or not. So the vertical pages work like "load more":
  VR opens `/directory/gaming` (etc.) in the tab and reads what the page fetched.

## Tags

Twitch has **two kinds of tags**, fetched differently:

- **Category tags** (fixed, set by Twitch; 41 on 2026-11-10: Action, Adventure Game, FPS,
  Shooter, RPG, MMO, Horror, IRL, Creative, Strategy, Simulation, Open World …): on each
  category as `game.tags(tagType: CONTENT) { id localizedName }`, and in the directory's own
  list as `node.tags` (with `isLanguageTag`). **The whole list:** `searchCategoryTags(userQuery:
  "", limit: 100)` (an empty query returns all of them; with text it filters: "sh" →
  Shooter, Shoot 'Em Up). The directory's "Search Category Tags" box uses it; **filtering**
  passes the tag ids in `games(options: { tags: [id] })`.
- **Stream tags** (free-form, set by each streamer, any text: "English", "PvP",
  "DropsEnabled"): `stream.freeformTags { name }`. A category page's "Search Tags" box uses
  `searchFreeformTags(userQuery, first: 100)` → `edges { node { tagName } }` (variants such
  as "PｖP" come back too); **filtering** passes names in `streams(options: { freeformTags:
  ["PvP"] })`. The streamer's language is both a free-form tag and `stream.language` ("EN"),
  filtered with `broadcasterLanguages: [EN]`.

## A category page (`/directory/category/<slug>`)

- **Header** (`game(slug)`): `displayName`, `viewersCount`, `followersCount`, its category
  tags, `description` (with a "View on IGDB.com" link on the page), `avatarURL` / box art.
- **Tabs:** Home (live channels), Videos, Clips.
- **Live channels:** `game(slug) { streams(first: 30, after, options: { sort,
  freeformTags, broadcasterLanguages }) }` (page query `DirectoryPage_Game`). **Sort** (the
  page's "Sort by"; the URL gets `?sort=`): Recommended For You `RELEVANCE`, Viewers (High
  to Low) `VIEWER_COUNT`, Viewers (Low to High) `VIEWER_COUNT_ASC`, Recently Started
  `RECENT`. Filters: Language and the tag search above.
- **Recent Recaps** (a shelf above the channels, `CategoryRecaps`): yesterday's top
  broadcasts in the category, each with a few clips.

## A live stream (`/<login>`)

- **What's playing:** `user(login) { id displayName profileImageURL(width: 300) followers {
  totalCount } roles { isPartner isAffiliate } stream { id title viewersCount createdAt type
  game { displayName slug } freeformTags { name } previewImageURL(width, height) } }`. Null
  `stream` = offline (then `lastBroadcast { title startedAt game }`).
- **About** (`ChannelRoot_AboutPanel`): `description`, followers, `channel.socialMedias {
  name title url }`, the team (`primaryTeam { displayName }`), and panels (`panels { id type
  … on DefaultPanel { title imageURL linkURL description } }`; images not drawable, but many
  panels have a `title` and a Markdown `description` as text, e.g. "Chat rules:", "Q n A",
  "Vote for your favorite VOD here!": show those; an image-only panel shows as its link).
  Panels often link to the channel's own websites (asmongold247's VOD voting is its own site,
  not a Twitch feature): VR shows the link's address but can't open outside sites.
- **Goals under the stream:** a channel's goals also show in the About area ("4,361
  followers to go! 245639/250000 Followers", with a heart button to follow): the same goals
  data as above the chat.
- **24/7 replay channels** (e.g. asmongold247, replaying another channel's VODs around the
  clock) are ordinary live streams to Twitch (`stream.type: "live"`, uptime of a day); nothing
  marks them as replays except the title.
- **"<channel> Viewers Also Watch":** a section of the left menu on a channel page (the page's
  `SideNav` with `channelName` set): a source for "more like this" in VR.
- **The page's queries** (about 90 on load): stream metadata, chat setup, channel points,
  polls, predictions, hype trains, drops, goals, pinned chat, shared chat, extensions and
  more. StreamXR needs only a handful (metadata, chat, follow).
- **Chat (live):** Twitch's IRC over WebSocket, `wss://irc-ws.chat.twitch.tv:443`. **Read-only
  needs no account:** `CAP REQ :twitch.tv/tags twitch.tv/commands`, `PASS SCHMOOPIIE`,
  `NICK justinfan<random digits>`, `JOIN #<login>` (verified: welcome, `ROOMSTATE` with
  `followers-only`, `slow`, `subs-only`, `emote-only`, `room-id`, then `PRIVMSG`s). Each
  message's tags: `display-name`, `color`, `badges` (e.g. `subscriber/12,premium/1`),
  `badge-info`, `emotes` (`<id>:<start>-<end>`), `first-msg`, `mod`, `subscriber`,
  `tmi-sent-ts`, `id`. Other lines to handle: `PING` (answer `PONG`), `USERNOTICE` (subs,
  raids), `CLEARCHAT` / `CLEARMSG` (removals). The page's own chat socket wasn't seen from
  the page (opened before the audit's hook, or in a worker), so StreamXR opens its own.
  **Sending** needs the signed-in user's token (`PASS oauth:<auth-token>`, `NICK <login>`):
  works ("Signed in" below).
- **Emotes:** `https://static-cdn.jtvnw.net/emoticons/v2/<id>/default/dark/2.0` (drawable).
  **Badges:** `badges { setID version title imageURL(size: DOUBLE) }` (562 global badges);
  a channel's own badges are in the page's `ChatList_Badges` (the raw field is still to
  find). Third-party emotes (7TV, BTTV, FFZ) aren't Twitch's: not planned.
- **Chat DOM** (for reference only): `[data-a-target="chat-line-message"]`,
  `.chat-scrollable-area__message-container`, `[data-a-target="chat-input"]`.
- **Page DOM:** `[data-a-target="stream-title"]`, `stream-game-link`,
  `animated-channel-viewers-count`, `follow-button`.

## Live chat in full (2026-11-10)

From two minutes on 12 of the busiest channels' chats (one anonymous socket joined to all of
them: about 2,700 lines), the chat column's page queries, and the page's live-update client.

**What arrives over IRC** (needs `CAP REQ :twitch.tv/tags twitch.tv/commands`):

- `PRIVMSG`: a message (about 94% of lines). Variants, told apart by tags:
  - **a reply**: `reply-parent-msg-id`, `reply-parent-display-name`, `reply-parent-user-login`,
    `reply-parent-msg-body`, plus `reply-thread-parent-*` (the thread's first message). The
    text starts with the `@name` being answered.
  - **first message in this channel**: `first-msg=1` (Twitch highlights it).
  - **Bits cheer**: `bits=500`, and the text holds the cheer word (`Cheer500`): the cheermote
    images come from the page's `BitsConfigContext_*` queries.
  - **highlighted with channel points**: `msg-id=highlighted-message`.
  - **a channel-point reward with text**: `custom-reward-id` (the reward's id; its name comes
    from the channel's rewards, below).
  - **`/me` messages**: the text is wrapped in `\u0001ACTION … \u0001` (shown in the user's
    color, in italics on Twitch).
  - **shared chat** (two or more channels' chats merged): `source-room-id` differs from
    `room-id` (none seen in this sample; the page's `SharedChatSession` query tells which
    channels share).
  - Other tags: `display-name`, `color` (empty: Twitch picks one), `badges` /
    `badge-info` (e.g. `subscriber/12` with `badge-info=subscriber/14`, the exact months),
    `emotes`, `mod`, `vip`, `returning-chatter`, `tmi-sent-ts`, `id`.
- `USERNOTICE`: an event, with a ready-made English sentence in `system-msg` (spaces as
  `\s`) and the details in `msg-param-*`; the text after `:` is the user's own message, if
  any. Seen: `sub`, `resub` (`msg-param-cumulative-months`, `sub-plan` Prime / 1000 / 2000 /
  3000, `sub-plan-name`), `subgift` (`recipient-display-name`, `gift-months`, `sender-count`),
  `submysterygift` (`mass-gift-count`: "is gifting 10 subs to the community"; the single
  gifts follow as `subgift`s with the same `origin-id`), `announcement` (`msg-param-color`
  PRIMARY / BLUE / GREEN / ORANGE / PURPLE), `viewermilestone` (watch streaks:
  `msg-param-value=30`), **`raid`** (`msg-param-displayName`, `msg-param-login`,
  `msg-param-viewerCount`, `msg-param-profileImageURL` with `%s` for the size; "1 raiders from
  … have joined!"), `primepaidupgrade` ("converted from a Prime sub to a Tier 1 sub!"),
  **`sharedchatnotice`** (an event from a shared-chat partner channel: `source-msg-id` is the
  original kind, e.g. `announcement`, plus `source-room-id` and `source-badges`). Not seen in
  23 minutes on 100 channels (in Twitch's IRC docs): `unraid`, `giftpaidupgrade`,
  `bitsbadgetier`, `charitydonation`.
- More `PRIVMSG` kinds from the long listen: `msg-id=animated-message` (a channel-points
  "animated message", `animation-id` e.g. `simmer`, `cosmic-abyss`),
  `skip-subs-mode-message` (bought with points to talk in subs-only mode), and **shared chat**
  messages (232 of them): `source-room-id` is the partner channel, with `source-badges`,
  `source-badge-info`, `source-id`, `source-only`.
- `NOTICE` on mode changes: `msg-id` `emote_only_on` / `_off`, `followers_on` / `_off`,
  `slow_on` / `_off`, `subs_on` / `_off`, with an English sentence ("This room is now in
  subscribers-only mode.").
- `CLEARCHAT`: a timeout (`ban-duration` seconds, `target-user-id`, the name after `:`), a
  ban (no `ban-duration`), or the whole chat cleared (no user): hide that user's messages.
- `CLEARMSG`: one message deleted (`target-msg-id`, `login`): Twitch shows "message deleted
  by a moderator." in its place.
- `ROOMSTATE`: chat modes on join and when they change (`followers-only` minutes, -1 off;
  `slow` seconds; `subs-only`; `emote-only`; `r9k` unique-chat).
- `USERSTATE` (signed in): your badges and color in this channel; `NOTICE`: refusals and
  mode messages (`msg-id`).
- `PING`: answer `PONG :tmi.twitch.tv` or the server disconnects.

**Chat history on opening:** raw `channel(name: "<login>") {
recentChatMessages { id sentAt deletedAt content { text fragments { text content {
__typename … on Emote { id token } … on User { login } } } } sender { displayName chatColor
} senderBadges { setID version } parentMessage { id sender { displayName } } } }` returns the
**last 50 messages** (verified raw, signed in), so VR chat opens already full, as Twitch's does
(the page's `MessageBufferChatHistory`).

**Badges:** global ones (`badges`, 562) plus the channel's own: raw `user(login) {
broadcastBadges { setID version title imageURL(size: DOUBLE) } }` (40 on that channel:
subscriber months, bits tiers, the channel's event badges). Look up a message's `badges` tag
by `setID/version`, the channel's first.

**Emotes:** an emote is `id` + `token` (+ `assetType` STATIC / ANIMATED, `type` GLOBALS /
SUBSCRIPTIONS / FOLLOWER …). Images: `…/emoticons/v2/<id>/<static|animated|default>/dark/
<1.0|2.0|3.0>` (CORS allowed; animated ones are GIFs: a canvas draws only the first frame, so
animation needs decoding, e.g. `ImageDecoder`). The channel's subscriber emotes: raw
`user(login) { subscriptionProducts { tier price emotes { id token } } }`. The emote picker's
list for you (signed in: globals, your subs, the channel's follower emotes):
`AvailableEmotesForChannelPaginated` (`channel.self.availableEmoteSetsPaginated`, 266 emotes
for a user with no subs).

**Above the chat** (Twitch shows these as cards over the messages):

- **Pinned message:** `GetPinnedChat` (`channel.pinnedChatMessages`), updates on topic
  `pinned-chat-updates-v1.<channelId>`.
- **Poll:** raw `user(login) { viewablePoll { id title status choices { title votes { total }
  } } }` (null when none), updates on `polls.<channelId>`. Voting is the mutation
  `ChannelPollContext_VoteInPoll` (`voteInPoll(input: VoteInPollInput)`, answering `voter {
  pollVoteBreakdown, pollTokenBreakdown { communityPoints } }` and `error { code }`; extra
  votes can cost channel points). Not sent: like Follow it's likely integrity-checked, so the
  page's own buttons.
- **Prediction:** `ChannelPointsPredictionContext` (`activePredictionEvents`,
  `lockedPredictionEvents`, `resolvedPredictionEvents`: `title`, `status`,
  `predictionWindowSeconds`, `outcomes { title color (BLUE / PINK) totalPoints totalUsers
  topPredictors }`, `winningOutcome`), updates on `predictions-channel-v1.<channelId>`.
- **Hype train:** `GetHypeTrainExecution` (`channel.hypeTrain { execution approaching }`, null
  when none). Its live topic is now **`hype-train-events-v2.<id>`** (subscribes; the older
  `hype-train-event-v2` is refused). Its message types, from Twitch's script:
  `hype-train-approaching`, `-start`, `-progression`, `-level-up`, `-conductor-update`,
  `-end`, `-cooldown-expiration`, `-rewards`, and shared-train ones.
- **Goals:** raw `channel(name) { goals(states: [ACTIVE]) { edges { node { id description
  currentContributions targetContributions } } } }` (without `states`, finished goals come
  back too). Live topic: `creator-goals-events-v1.<id>`.
- **Leaderboards** (`ChannelLeaderboards`): the row at the very top of the chat, rotating
  through the channel's top gift givers, cheerers and clippers with medals ("Clip Rank 1"
  images from `static-cdn.jtvnw.net/twilight-static-assets/`). Raw (verified on
  asmongold247): `user(login) { channel { leaderboardTimePeriod (WEEK / MONTH)
  leaderboardSet(first: 3) { bits { items { edges { node { rank score user { displayName } }
  } } } subGift { … } } } }`; the clips board's field name is still to find. VR could show it
  as one line above the chat; optional.
- **Chat timestamps:** Twitch can show each message's time ("9:37"; a viewer's chat setting,
  `.chat-line__timestamp`); every IRC message carries `tmi-sent-ts`, so VR can offer the same
  as an option.
- **Chat rules** (shown before your first message): raw `user(login) { chatSettings { rules
  followersOnlyDurationMinutes slowModeDurationSeconds isEmoteOnlyModeEnabled
  isSubscribersOnlyModeEnabled } }`; `ChatRoomState` adds the email / phone verification
  rules.

**Live updates (the page's client):** `window.__twitch_pubsub_client.listen({ topic }, callback)`
(the callback gets a JSON string; the result's `listenPromise` resolves `{ status: "success" }`;
calling the result unsubscribes). Subscribed fine (2026-11-10): `video-playback-by-id.<id>`
(**viewer count**, about every 30 s: `{ type: "viewcount", server_time, viewers, collaboration_viewers, costream_viewers }`, checked 2026-11-15; the controls panel's count follows it since 1.0.43; stream up / down should
come here too, unchecked),
`broadcast-settings-update.<id>` (title / category changes), `polls.<id>`,
`predictions-channel-v1.<id>`, `community-points-channel-v1.<id>`,
`pinned-chat-updates-v1.<id>`, `raid.<id>`, `stream-chat-room-v1.<id>`,
`channel-ad-poll-update-events.<id>`, `hype-train-events-v2.<id>`. Refused:
`hype-train-event-v2.<id>`, `stream-change-v1.<id>`. One page holds a limited number of
topics (about 20 channels × 7 topics went through, the rest were refused), so subscribe only
to the channel being watched. Twitch's script names about 80 topics; the ones that matter
for viewers: `polls`, `predictions-channel-v1`, `hype-train-events-v2`, `raid`,
`community-points-channel-v1` (rewards redeemed, points earned), `pinned-chat-updates-v1`,
`creator-goals-events-v1`, `broadcast-settings-update`, `video-playback-by-id`,
`shared-chat-channel-v1`, `celebration-events-v1`, `charity-campaign-donation-events-v1`.

**What the live topics send** (23 minutes on 18 busy channels, 2026-11-10; each message is
`{ type, data }`; some exceed 2,500 characters):

- `predictions-channel-v1`: `event-updated` (about 400 in 23 minutes: one per change),
  `data.event` = `id`, `title`, `status` (ACTIVE → LOCKED → RESOLVE_PENDING → RESOLVED),
  `prediction_window_seconds`, `created_at` / `locked_at` / `ended_at` (+ who),
  `outcomes[]` (`id`, `title`, `color`, `total_points`, `total_users`, `top_predictors[]` with
  `user_display_name`, `points`, `result`, `badge`), `winning_outcome_id`.
- `hype-train-events-v2`: `hype-train-start`, `hype-train-progression`, `hype-train-level-up`
  (`level`, `progress { value goal total remaining_seconds }`, `rewards[]` of emotes with
  `set_id` / `token`, `time_to_expire`, `all_time_high_state`), `hype-train-conductor-update`
  (`source` SUBS / BITS, `user { display_name profile_image_url }`, `participations`).
- `creator-goals-events-v1`: `goal_updated` (`goal { contributionType` FOLLOWERS /
  SUBSCRIPTIONS …, `state`, `currentContributions`, `targetContributions`,
  `progressBarAccentColor`, `progressBarBackgroundColor }`), about every follow.
- `pinned-chat-updates-v1`: `pin-message` (`pinned_by`, `message { sender { display_name
  chat_color badges } content { text fragments } type` MOD / PAID, `starts_at`, `ends_at` }),
  `unpin-message` (`unpinned_by`, `reason`).
- `community-points-channel-v1`: `reward-redeemed` (`redemption { user, reward { title cost
  prompt image background_color }, user_input }`), `custom-reward-updated`.
- `polls`: no poll ran on those 18 channels in 23 minutes; its messages are still unseen.

**Following another channel** (checked 2026-11-16, signed in): a channel's Videos page
(`/<login>/videos`) has that channel's Follow button in its header
(`[data-a-target="follow-button"]`, `aria-label` "Follow Vinesauce"; `unfollow-button` once
followed). Moving the page there works for an offline channel (the stream playing goes on in the
mini player), but **a live channel's pages start its own stream** in a "LIVE NOW" player at the
top, replacing yours (seen in the headset, 1.0.53). So VR loads that page in a hidden frame
instead (Twitch serves `x-frame-options: SAMEORIGIN`, so its pages can frame its own): the Follow
button shows in it within about 2.5 s, before any video starts; VR presses it there (unfollowing
also answers Twitch's "Unfollow" question), mutes anything the frame plays, and removes the frame
(1.0.54: `twitchPage.followChannel`). StreamXR's own scripts don't run in frames. **The button shows
before the page is ready**: a press right away is ignored (no request); a press a few seconds
later sends `FollowButton_FollowUser` (`input: { disableNotifications, targetID }`) and the
button turns to Unfollow; unfollowing in the frame shows Twitch's question and works too (both
checked 2026-11-16 on Vinesauce, followed and unfollowed again with the maintainer's OK). VR waits
2.5 s, then presses up to 3 times while nothing changes (1.0.55); if that still doesn't take,
it loads the page once more and tries again, and Twitch's own answer (`isFollowing`) decides
whether it worked (1.0.56: the headset saw one follow in three not take). **Twitch flips its
button as soon as it's pressed, before its request is done**: removing the frame at that moment
cancels the request (an unfollow reported done never happened, 1.0.57). So the frame now stays
until Twitch's own answer (`isFollowing`, asked each second for up to 6 s) shows the change,
and that answer alone decides success (1.0.58).


**Redeeming a reward** (checked 2026-11-16, signed in, read only; the maintainer opened the
reward pages): the channel-points button (`[data-test-selector="community-points-summary"]
button`, "Bits and Points Balances") opens the "Power-ups & Rewards" popup
(`.reward-center__content`). A one-time intro ("Get Started!") comes first. Tabs All /
Power-Ups / Rewards; the channel's prediction shows as a tile there too ("Prediction ended …").
Each reward is a `rewardListItem--*` tile (its cost, its title) holding a button; pressing it
opens the reward's page (title, description, Back / More options / Close) with one button, a
component whose props are `{ text, cost, disabled, fullWidth, balance }`: "10,000 Required"
and greyed while you can't afford it, the redeem button otherwise. A reward that asks for text
(`isUserInputRequired`) and Highlight My Message are redeemed by writing in the chat box, which
switches to that reward ("Highlight My Message 100 … Send a message"). VR redeems the others
through this popup (1.0.50: `twitchPage.redeemReward`); the redeemed page's own words are still
to see. **Rewards paid with Bits** (`pricingType: BITS`, `bitsCost`, e.g. 1,000 Bits) read
`cost: 0`: VR shows their Bits price and never redeems one (1.0.52).

**Channel points** (signed in, `ChannelPointsContext`): the channel's points name and icon
(null = Twitch's default), `customRewards` (title, cost, prompt, `isUserInputRequired`,
enabled / paused) and `automaticRewards` (Highlight My Message, Unlock a Random Sub Emote …
with costs), and your `communityPoints { balance availableClaim { id } }`. **The bonus
chest works through Twitch's button** (tested 2026-11-10): about 15 minutes into watching,
`availableClaim` got an id and the page showed `[aria-label="Claim Bonus"]`; pressing it
sent `ClaimCommunityPoints` (`{ channelID, claimID }`, with the integrity token) and the
balance went 30 → 80 (+50, `pointsEarnedBaseline: 50`), the button gone. Another chest came
about 15 minutes later. Redeeming rewards and predicting spend points: not tested.

**Earning points and streaks while watching in VR** (2026-11-10): with the page's own player
playing (as in VR, which draws that player's video), the test account earned **10 channel
points** and a **watch streak** on asmongold247 within minutes, with nothing else done. The
watch-time reports don't appear in the page's own requests (no `spade.twitch.tv` / `track`
calls seen from the page), so they likely come from the player itself, which runs in a
worker. So VR watching counts as long as Twitch's player keeps playing; the headset test
should confirm points still rise during a long VR session. Live point gains arrive on the
signed-in topic `community-points-user-v1.<userId>` (subscribes with the auth token; its
messages weren't seen in 80 s: points come every few minutes).

**Watch streaks** (signed in): raw `batchGetWatchStreaks(filter: ALL) { channel {
displayName } value achievedAt isSuspended state expiresAt }` (verified: `value: 1`, `state:
ACTIVE` on asmongold247 after watching it). Sharing a streak puts the `viewermilestone`
event in chat (`msg-param-category=watch-streak`, the points reward in `copoReward`); the
page's `IsWatchStreakShared` / `SuspendedWatchStreaks` queries say whether it's shared or
lapsed. Sharing is a write (not tried). In VR: the streak on the Points extra ("🔥 3"),
read-only.

**Bits and cheers:** a cheer is a chat message with `bits=<amount>` and a cheer word in the
text (`Cheer500`, or a channel's own prefix). The images: raw `cheerConfig { displayConfig {
colors { bits color } scales types { animation extension } } groups { templateURL nodes {
prefix type tiers { bits } } } }` (32 global prefixes; tiers 1 / 100 / 1000 / 5000 / 10000 /
100000, colors gray `#979797`, purple `#9c3ee8`, teal `#1db2a5`, blue `#0099fe`, red
`#f43021`, gold `#f3a71a`); a channel's own: `user(login) { cheer { cheerGroups { templateURL
nodes { prefix tiers { bits } } } } }`. URL:
`https://d3aqoihi2n8ty8.cloudfront.net/actions/<prefix, lowercase>/dark/<static|animated>/
<tier>/<scale>.<png|gif>`; a word's tier is the highest tier its amount reaches (`Cheer500` →
the 100 tier). Drawable (CORS allowed, 56 px at scale 2; animated ones are GIFs, first frame
unless decoded). Sending Bits or buying them spends money: left out of VR, as Subscribe.
- **Power-ups** (bought with Bits): gigantified emotes (the page's `SendGigantifiedChatEmote`;
  in chat a message with `msg-id=gigantified-emote-message`, from Twitch's IRC docs, not seen),
  message effects (`msg-id=animated-message`, `animation-id`: seen), on-screen celebrations
  (`POWERUPS_CELEBRATION`, the `celebration-events-v1` topic). VR shows the first two in chat
  (a bigger emote, a colored message); celebrations are drawn by Twitch over its own player,
  not in the video.
- **Paid pins:** a pin's `type` can be PAID (from `pinned-chat-updates-v1`; none seen; the
  older Hype Chat pins carried `pinned-chat-paid-*` tags). Shown like other pins.

**User cards** (clicking a name, `ViewerCard` / `ViewerCardHeader`): the user's avatar,
banner, account date, the badges they show here, sub tenure ("Previously Subbed for 6
Months"), follow date, the channel's sub products; buttons Gift a Sub, Follow, Whisper.

**Chat settings** (the gear under the chat, `chat-settings`; audited signed in, 2026-11-10,
nothing changed):
- **Chat Filters** (`chat-filter-item-click-target`): "Enable filtering in chat" (off) and
  four kinds to hide, across all channels: Discrimination (on), Sexually Explicit Language
  (on), Harassment (on), Profanity (off). Twitch marks messages itself: the IRC `flags` tag
  (`<start>-<end>:<kind>.<level>`, kinds **A** harassment / aggressive, **I** identity /
  discrimination, **S** sexual, **P** profanity), so VR can hide the same messages.
- **Pause Chat** (`chat-pause-menu`): Scroll Only (default) / Mouseover / Hold Alt Key /
  Mouseover + Alt ("Chat will always pause when scrolling").
- **Screen Reader Auto Announce** (on).
- **Chat Appearance** (`chat-appearance-selector`): Font Size (Default and four sizes),
  **Readable Colors** (on: name colors adjusted to read on the dark background), **Emote
  Animations**, **GIF Animations**, **Show GIFs in Chat** (Twitch's own GIFs in chat: a newer
  feature, the page's `getGifPickerConfig`; how a GIF message arrives over IRC is unchecked),
  **Celebrations**, **Timestamp For New Messages** (off), **Replies in Chat**
  (`replies-appearance-selector`: **Minimum**, "Hide context for replies in Chat. Context will
  be expanded only for replies to your messages and replies sent by you", or **Expanded**,
  "Always display context for replies in Chat": the default).
- Emote Attribution (a link), View Chat Rules, Hide Chat, Popout Chat. "Chat Identity" (your
  name color and badge) didn't show for the test account (no badges to choose).
- **Where they live:** the browser, not the account: `localStorage` `chatSettings` (JSON:
  `viewerChatFilterEnabled`, `viewerChatFilterSettings { A, I, P, S }`, `fontSizePreference`,
  `repliesAppearancePreference` "expanded", `showTimestamps`, `enableMessageEffects`,
  `fadeSharedChats`, `showModIcons`, `showModerationActions`, `showAutoMod*`,
  `showMessageFlags`), plus `emoteAnimationsEnabled`, `gifAnimationsEnabled`, `gifsEnabled`,
  `celebrationsEnabled`. So VR can read the viewer's own choices from Twitch and apply them.
- **In VR:** see "Chat settings in VR" in the panels plan.

**GIFs in chat** (verified 2026-11-10): channels can allow Twitch's GIF picker (raw
`gifPickerConfig(channelID) { isEnabled isAllowlisted contentRating }`, e.g. `G_PG`; on for
the top channel checked). A GIF message arrives over IRC as a `PRIVMSG` whose text is the
GIF's title in brackets ("[Summer Omg GIF by TRT]") with a new tag **`gifs=<start>-<end>|<gif
id>|<url>`** (the text range it replaces, the id, the address on Giphy, e.g.
`media3.giphy.com/media/<id>/giphy.gif?…`); in the chat history it's a fragment `content {
… on GifContent { id url } }` (that field needs a signed-in request). Giphy's images can be
drawn: `giphy.gif` (animated, 480 px), `giphy_s.gif` (still), `200w.gif` (smaller). VR shows
the picture in the message (still unless GIF animations are on), its title as the label.
Sending a GIF is the page's `sendGifMessage` (a GIF search through Giphy with the channel's
`apiKey`): not planned. The images come from Giphy's servers, as on Twitch's page.

**Chat DOM** (reference, `data-a-target` unless noted): `chat-scroller`;
`chat-line-message` (with `data-a-user`; `aria-label` "<name>: <text>"), inside it
`chat-badge`, `chat-message-username`, `chat-line-message-body`, `chat-message-mention`;
`chat-deleted-message-placeholder`; `test-selector` `user-notice-line` (events such as
"Redeemed Highlight My Message"); `chat-input`, `chat-send-button`, `emote-picker-button`,
`bits-button`, `chat-settings`, `test-selector` `community-points-summary` and
`copo-balance-string` (your points), `chat-input-tray-click-container` (e.g. "Followers-Only
Chat"); `viewer-card` and `viewer-card-close-button`; `.stream-chat-header`.

**`!` commands and `/` commands:** a message starting with `!` (`!time`, `!drops`,
`!discord`) is a **chat bot command**, not a Twitch feature: the channel's bot (Nightbot,
StreamElements, Fossabot, Moobot) answers in chat, often as a reply (seen: Fossabot answering
`!time` as a `/me` reply). Each channel has its own; Twitch has no list of them (streamers
put some in the title). For StreamXR they're ordinary messages, read and sent as text. A
message starting with `/` is **Twitch's own command**, handled by Twitch's page, not sent as
text: VR sends `/me <text>` as an IRC `ACTION` (`\u0001ACTION <text>\u0001`), and answers
the others (`/w`, `/color`, `/ban` …) with "not available in VR" rather than posting them.

**Commands popup (planned, the maintainer, 2026-11-10; design-choices.md):** a **Commands**
button beside the VR chat field opens a list of the channel's `!` commands, built only from
Twitch: (1) `!words` in the stream title (`broadcastSettings.title`), (2) the `!commands`
chat uses, from the 50 messages of history and every message since, with which ones a bot
answered (a reply to the command, from an account with a `bot-badge` or a known bot name),
ranked by use, (3) `!words` in the About panels' text. Each row shows where it came from
("in the title", "answered by StreamElements"). One tap sends it; a command people always
follow with more text (e.g. `!songrequest <song>`) goes into the chat field with the keyboard
instead. Not used: the bots' own websites (Nightbot, StreamElements, Fossabot, Moobot publish
command lists, but reaching them would break the README's "only talks to the sites it
supports"). Twitch's `/` commands aren't listed (nearly all need typed text after them).

**Not covered by StreamXR** (not Twitch's): third-party emotes (7TV, BTTV, FFZ) that many
chats use as plain words.

## A channel page (`/<login>`, `/<login>/about`, `/videos`, `/clips`, `/schedule`)

- **Tabs:** Home, About, Clips, Videos, Schedule (and Chat). The channel header: banner
  (`bannerImageURL`), avatar, name, followers, Follow, Gift a Sub, Subscribe.
- **Home** (`ChannelVideoShelvesQuery`): shelves such as "Featured Clips", "Recent
  broadcasts", "Recent highlights and uploads", each with "View All" links
  (`/videos?filter=archives&sort=time`, `filter=highlights`, `filter=all`).
- **Videos:** `user(login) { videos(first, after, type: ARCHIVE | HIGHLIGHT | UPLOAD |
  PAST_PREMIERE, sort: TIME | VIEWS) { edges { cursor node { id title lengthSeconds
  viewCount publishedAt broadcastType previewThumbnailURL(width, height) game { displayName
  } } } pageInfo { hasNextPage } } }`. A VOD still being recorded has a "processing"
  thumbnail (`vod-secure.twitch.tv/_404/404_processing_…`). The cursor came back the same on
  every edge (only the last one matters).
- **Clips:** `user(login) { clips(first, after, criteria: { period: LAST_DAY | LAST_WEEK |
  LAST_MONTH | ALL_TIME, sort: VIEWS_DESC }) { edges { node { id slug title viewCount
  durationSeconds createdAt thumbnailURL curator { displayName } game { displayName } } } } }`
  (the `criteria` argument is needed: without it the field came back null).
- **Schedule:** `channel { schedule { segments { startAt endAt title categories {
  displayName } } } }` (no `first` argument; null for a channel without a schedule).
- **Live and offline:** a live channel's Videos tab shows the stream in a small player
  (`playerType: "channel_home_live"`).
- **An offline channel** (checked on shroud, 2026-11-10): the player shows the channel's
  offline banner (`user { offlineImageURL }`, 1920×1080, drawable) with a "Most Recent Video"
  card (its latest VOD: `videos(first: 1, sort: TIME)`), no `<video>` playing; `lastBroadcast
  { title startedAt game }` says what was streamed last; chat stays open. VR shows the banner
  on the screen with the last stream and a "Watch the latest video" choice. (Twitch no longer
  has reruns or hosting.) Going live and offline arrive on the live-update topic
  `video-playback-by-id.<id>` as `stream-up` / `stream-down` (from Twitch's script), with
  `commercial` when the channel starts an ad break.

## A VOD (`/videos/<id>`)

- Plays through the same player (`MediaSourceHandle`, drawable), with `getDuration` and
  `seekTo`.
- `video(id) { title lengthSeconds seekPreviewsURL … }`: `seekPreviewsURL` is a storyboard
  JSON on CloudFront: `[{ quality: "low" | "high", width: 160 | 220, height: 90 | 124,
  count, cols: 5, images: ["<id>-low-0.jpg", …] }]`, the images next to the JSON (verified:
  the JSON and its images can be drawn), for previews while seeking.
- **Chat replay** (audited 2026-11-10): `video(id) { comments(contentOffsetSeconds: <s>) {
  edges { cursor node { id createdAt contentOffsetSeconds commenter { id login displayName }
  message { userColor userBadges { setID version } fragments { text emote { emoteID from } }
  } } } pageInfo { hasNextPage } } }` works raw, signed out. A batch is about 50 messages
  (30-50 seconds of a busy chat), starting a little **before** the time asked for (asked 600 s,
  got 591-638 s).
  - **The next batch:** by cursor (`comments(after: <cursor>)`, as Twitch's page does)
    **fails without the integrity token** ("failed integrity check"), but **asking by time
    again works**: ask for the last message's time + 1 s and drop the messages already held
    (by `id`; batches overlap). So StreamXR steps through a VOD's chat by time, with no token.
  - **How Twitch's page does it:** one batch when the VOD opens, the next (by cursor) as
    playback reaches the end of the last one, and a fresh one by time after a seek (asked
    14961 s, got 14942-14990 s). VR does the same by time: keep a batch ahead, refetch on a
    seek or a big jump, show each message when the video passes its `contentOffsetSeconds`
    (which follows the playback speed by itself).
  - **What a message holds:** the sender (name, color: `userColor`, null = Twitch picks one),
    their badges (`userBadges`, looked up as for live chat), and the text as fragments with
    emotes (`emote.emoteID`; an emote-only message has empty text and shows as images). Only
    plain messages are replayed: no subs, raids or other events, no reply line, no deleted
    ones (they're gone).
  - **Which videos:** past broadcasts and highlights have replay (a highlight's times match
    the highlight); uploads have no chat.
  - **The page:** the column is titled "Chat on Videos", has **no chat field** (replay is
    read-only), and each message starts with its time in the VOD ("4:09:02") as a button
    that jumps the video there. DOM: `.video-chat`, `.vod-message`, `chat-message-username`,
    `chat-message-text`, `chat-badge`, `chat-message-mention`. In VR: the same read-only
    chat in the chat panel (no field, no Commands button), a message's time as a "jump
    here" button.
- **Chapters** (raw, verified): `video(id) { moments(first: 10, momentRequestType:
  VIDEO_CHAPTER_MARKERS) { edges { node { type description positionMilliseconds
  durationMilliseconds details { … on GameChangeMomentDetails { game { displayName
  boxArtURL } } } } } } }`; chapters are category changes (`GAME_CHANGE`).
- Muted parts (copyrighted music) come from `VideoPlayer_MutedSegmentsAlertOverlay`.

## A clip (`/<login>/clip/<slug>`)

- `ClipMetadata`, `VideoAccessToken_Clip` (the MP4 address), chat around it
  (`VideoCommentsByOffsetOrCursor`). **Not drawable** in VR (see "The video and the player").

## Search (`/search?term=`)

- Results (page query `SearchResultsPage_SearchResults`, field `searchFor(userQuery,
  platform: "web")`): `channels` (users with `stream`, `followers`, `lastBroadcast`,
  `latestVideo`, `topClip`, `totalMatches`), `channelsWithTag`, `games`, `videos`,
  `relatedLiveChannels`, `collections`. Raw (verified): `searchFor(userQuery: "minecraft",
  platform: "web") { channels { totalMatches edges { item { … on User { login stream { id } }
  } } } games { edges { item { … on Game { slug } } } } videos { edges { item { … on Video {
  id title } } } } }`.
- **Suggestions while typing:** `searchSuggestions(queryFragment, withOfflineChannelContent:
  false) { edges { node { text content { __typename … on SearchSuggestionChannel { login
  isLive } … on SearchSuggestionCategory { game { slug } } } } } }` (verified).

## Signed in (2026-11-10, a test account following no channels and two categories)

- **Following** (`/directory/following`): tabs Overview, Live (`/live`), Videos (`/videos`),
  Categories (`/games`), Channels (`/channels`). The page's queries (saved queries, sent by
  operation name and a hash of the query; the hashes change with Twitch's builds, so the
  code keeps its own table and re-learns them from the page's requests, and they aren't
  written here): `FollowingLive_CurrentUser` (`{ limit: 30, imageWidth: 50,
  includeCostreaming: true }` → `currentUser { follows { totalCount } followedLiveUsers {
  edges, pageInfo } }`), `FollowedVideos_CurrentUser` (`{ limit: 30 }`),
  `FollowingGames_CurrentUser` (`{ limit: 30, type: "LIVE" }`), `FollowedIndex_FollowCount`,
  `FollowedStreamsContinueWatching` (`viewedVideos`: Continue watching),
  `FollowingPage_RecommendedChannels`. Raw, these work:
  `currentUser { followedGames(first, type: LIVE | ALL) { nodes { slug displayName
  viewersCount } } viewedVideos(first) { … } }`.
- **Is a channel followed:** `user(login) { self { follower { followedAt
  disableNotifications } } }` (null when not followed; works raw).
- **Follow / Unfollow:** the page's mutations `FollowButton_FollowUser` (`followUser(input:
  FollowUserInput { targetID, disableNotifications })`) and `FollowButton_UnfollowUser`
  (`unfollowUser(input: UnfollowUserInput { targetID })`), each answering `follow {
  disableNotifications user { … } }` and `error { code }`. **Sent by StreamXR itself, both
  fail** with `"failed integrity check"` (`IntegrityCheckFailed`, a `challenge: { type:
  "integrity" }`): they need the page's `Client-Integrity` token, Twitch's anti-bot check,
  which StreamXR must not make or copy. **Pressing the page's own buttons works** (verified
  on the "twitch" channel, then undone): `[data-a-target="follow-button"]` (aria-label
  "Follow <name>") sends `FollowButton_FollowUser` with the integrity token; then the button
  becomes `[data-a-target="unfollow-button"]` ("Unfollow <name>"), which opens a confirm
  whose `[data-a-target="modal-unfollow-button"]` ("Yes, unfollow") sends
  `FollowButton_UnfollowUser`. So Follow in VR presses the page's button (for the channel
  whose page is open; another channel's means opening its page first, which changes the
  stream), and checks the result with `self.follower`.
- **Left menu** (`SideNav`, signed in, following no channels): "Recommended Categories" and
  "Live Channels". With follows it should add "Followed Channels" (unchecked).
- **Chat, signed in:** the same IRC socket with `PASS oauth:<auth-token>` and `NICK <login>`
  is accepted (welcome, then `USERSTATE` with your own `badges`, `color`, `display-name`,
  `emote-sets`, `mod`, then `ROOMSTATE`). **Replying works** (verified 2026-11-10, a reply
  to the account's own earlier test message, seen by a second, anonymous connection):
  `@reply-parent-msg-id=<the message's id> PRIVMSG #<channel> :<text>`. Only the id is
  needed: Twitch fills in `reply-parent-display-name`, `-msg-body`, `-user-login`,
  `reply-thread-parent-*`, and puts `@<name> ` at the start of the text itself (so VR doesn't
  add it). The parent can be older than the chat history (`recentChatMessages` was empty for
  an offline channel a while later). Planned in VR: a Reply button on a pointed-at message,
  the field showing "Replying to @name" with an ×, and the "Replying to @name: …" line above
  replies. **Sending works:** `PRIVMSG #<channel> :<text>`
  (one test message in the account's own channel); Twitch acknowledges it with another
  `USERSTATE` carrying the message's `id` (IRC doesn't echo your own message back, so VR
  adds it to the list itself). A refused message comes back as a `NOTICE` with a `msg-id`
  (e.g. followers-only, slow mode, a verified email or phone required): show it.

- **Popout player:** `/popout/<login>/player` no longer exists ("Unless you've got a time
  machine, that content is unavailable"); StreamXR uses the channel page.

## Still to audit

- The left menu with followed channels.
- A restricted (subscriber-only or geo-blocked) stream or VOD's own message on the page.
- In the headset: Twitch in the Steam Frame's Chromium, and quality / frame rate in VR.
- Chat: a poll's live messages; voting and redeeming for real (likely the page's buttons,
  as Follow); the rare `unraid`, `giftpaidupgrade`, `bitsbadgetier`, `charitydonation`.
- Permissions: an optional host permission plus `scripting`, built in 1.0.60 (`design-choices.md`, "Turning a site on").
- Ads: when one plays live, what marks it (label element, player events).
- The player's event names (`addEventListener`).
- An offline channel's home (a hosted / rerun state, the offline banner).
- Raw field names for vertical pages, search results, channel badges and chapters.
- Popout player (`/popout/<login>/player`), theater mode, and whether Twitch's own
  fullscreen interferes with WebXR.

## Plan for the site layer (`src/sites/twitch/`)

Mirrors YouTube's (`docs/youtube.md`, "The site modules"); the `twitch-*.js` files are the
only code that talks to Twitch:

- `page/twitch-data.js` (`ns.twitchData`): `gql(query, variables)` (raw queries, `Client-Id`
  from the page; the auth header when signed in), cursors and paging, image URL helpers
  (sizes for box art and previews).
- `page/twitch-player.js` (`ns.twitch`): finds `mediaPlayerInstance` and wraps it (play,
  pause, seek, volume, qualities, latency, state), plus the `<video>`.
- `page/twitch-page.js` (`ns.twitchPage`): what's on screen (live / VOD / clip / browse),
  in-page navigation (`pushState` + `popstate`), Follow (signed in).
- `page/twitch-browse.js` (`ns.twitchBrowse`): home (featured, shelves), categories and their
  tags, Live Channels, vertical pages, a category's streams (sort, tags, language), search
  and suggestions.
- `page/twitch-channel.js` (`ns.twitchChannel`): a channel's header, About, panels (text),
  videos, clips, schedule.
- `page/twitch-chat.js` (`ns.twitchChat`): live chat over IRC (anonymous read; send when
  signed in), emotes and badges; VOD chat replay by offset.
- `page/provider/`: the provider and its panel controllers, built from the five standard
  styles; it reuses the live chat panel's style. Its colors: design-choices.md.
- `ui/`: the VR button on Twitch's player and top bar; `home/site.js` for the Dashboard.
