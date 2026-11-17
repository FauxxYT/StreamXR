# Video Page Features

YouTube watch-page features that the code can already read or control (in the
`src/sites/youtube/page/youtube-*.js` modules) but that the VR interface doesn't use yet. Ordered from
least to most work. Tick an item off (or delete it) when it ships in VR.

Full data inventory with live-probed notes: the maintainer's private "YouTube Watch Page Data" notes (not
published; what matters from them is in this file and docs/youtube.md).

## Small: a button or switch on something that already exists

- [x] ~~**Loop on/off**~~ DONE (v0.25.0: Playback group in Format Settings)
  - ~~Code: `youtube.loop()`, `youtube.setLoop(on)`~~
- [x] ~~**Autoplay on/off**~~ DONE (v0.25.0: next to Loop)
  - ~~Code: `youtube.autoplay()`, `youtube.setAutoplay(on)`~~
- [x] ~~**Audio track menu**~~ DONE (v0.27.0: an "Audio" tab in Settings, only on videos with
  more than one track; a grid of tracks marked auto-dubbed / original)
  - ~~Code: `youtube.audioTracks()`, `youtube.setAudioTrack(id)`~~
- [x] ~~**Live streams**~~ DONE (v0.26.0: red "● LIVE" label in place of the time; grey
  with "−0:45" when behind, click it to jump back to live; seek bar = the rewindable part)
  - ~~Code: `youtube.live()`, `youtube.goLive()`~~
- [x] ~~**Playlist controls**~~ DONE (v0.23.0-0.24.0: Previous/Next buttons with hover
  cards, "Playlist 3 / 25 · name", Playlist tab in Up Next)
  - ~~Code: `youtube.playlistPosition()`, `youtube.nextVideo()`, `youtube.previousVideo()`,
    `youtube.playAt(index)`, `youtubeContent.playlist()`~~

## Small to medium: additions to existing panels

- [x] **3D Top & Bottom on the cinema screen** DONE (0.101.68 to 0.101.71, verified in the headset 2026-11-05; icon `3d_2`
  like side by side; the frame check (Step 0) was skipped: the full / half rule covers both;
  works in the headset; some videos' 3D felt harsh (e.g. `xITP9xUlbKQ`), so 0.101.69 adds
  **3D depth** and **Swap eyes** for both 3D formats (Settings → 3D Cinema since 0.101.70); requested by
  [u/Timtronic125](https://www.reddit.com/user/Timtronic125) on Reddit): some 3D videos reach
  desktop with both eyes **stacked** in one frame (left eye on top, as a rule), and today show as
  one squashed or doubled picture. A new Format menu entry, **"3D Top & Bottom"**, right after 3D
  side by side, gives each eye its half, as `flatsbs` does across. Picked by hand, like SBS
  (YouTube's data doesn't mark these videos).
  - Test videos (the maintainer's picks): `v4Bp9os8HrM`, `XW0mOp_gLEw`, `J6IbDKltXJs`,
    `BDAAmGVjw5s`, `hzgqUZ1DMms` (youtube.com/watch?v=...).
  - **Step 0, look before building:** for each test video, the popup's **Save video frame**
    (the raw frame as YouTube sends it) shows the layout: **full** top & bottom (two full 16:9
    pictures stacked, a tall frame, about 0.89:1) or **half** (each eye squeezed into half of a
    16:9 frame), which eye is on top, and whether any of them reaches desktop as one eye only
    (then it's not this format: desktop YouTube's limit, decisions/0002).
  - **Code** (one format id, e.g. `flattb`; the shell, no YouTube code):
    - `shared/formats.js`: the id after `flatsbs` in `IDS`; `isTb`; `eyeSpans` grows from
      across only (`[scale, offset]`) to both directions (`[scaleX, scaleY, offsetX, offsetY]`:
      top & bottom = the top half for the left eye, the bottom for the right); `isFlat` takes it.
      Then regenerate the `ui/shared/` copy.
    - `cinema-screen.js`: the screen's and the glow's shaders read the frame through a 2D
      transform (`uUvX` vec2 -> a vec4 like `video-sphere.js`'s `uUvXform`); `eyeAspect`: a
      frame taller than about 1.2:1 is full top & bottom (one eye = twice the frame's ratio),
      else half (shown at the frame's ratio, as half SBS is).
    - `video-sphere.js` already takes a 2D transform (`uUvXform`), so the 4-number `eyeSpans`
      just has to be passed through (no new sphere format now).
    - `vr-panel/panel-pass.js` (the glass blur behind the panels samples the screen per eye):
      its `uUvX` becomes 2D too, for the 'screen' and 'sphere' backdrops; `xr-session.js` /
      the screen's `backdrop()` hand it over.
    - `vr-panel/panel-ui.js` `FORMAT_ICONS`: `3d_2`, the same as 3D side by side (the
      maintainer's pick).
    - Strings (en, es): `format.flattb` "Cinema screen 3D top and bottom (both eyes in one
      frame)" and `format.short.flattb` "Cinema 3D\ntop & bottom"; the popup's format picker and
      the Format menu list it from `IDS` on their own.
  - **Check in the headset:** depth looks right (not inside out: if it is, the eyes are the
    other way round on that video), the screen's shape is right for full and half, the glass
    behind the panels matches each eye, captions and the pause symbol sit right, and switching
    back to 2D / SBS still works.
  - **Later, if asked:** 180° / 360° top & bottom (over-under) on the sphere: with 2D
    `eyeSpans` in place it's mostly new ids (`180tb`, `360tb`) and their strings and icons.

- [x] ~~**Endless Up Next**~~ DONE (v0.20.1: loads the next batch near the last page)
  - ~~Code: `youtubePage.loadMoreRecommendations()`~~
- [x] ~~**Playlists and mixes in Up Next**~~ DONE (v0.27.0: merged into Recommended where
  YouTube puts them, labelled "Mix" / "Playlist"; they open as playlists. Signed out,
  YouTube suggested none on the videos checked, so this is unverified until seen signed in)
- [x] ~~**Chapter list**~~ DONE (v0.28.0: "Chapters" tab of the new Description panel; the
  Description panel is where the description text (below) will go as a second tab)
  - ~~Code: `youtubeContent.chapters()`~~
- [x] ~~**Most Replayed graph on the seek bar**~~ DONE (v0.41.0: a soft curve over the seek
  bar while it's pointed at or dragged, as on YouTube)
  - ~~Code: `youtubeContent.mostReplayed()`~~
- [ ] **Premium features** (the maintainer, after 0.78.4): YouTube Premium's extras in VR, marked with
  Material Symbols' **Diamond** icon: **purple** when you don't have Premium (an upsell, like
  YouTube's own), **YouTube Red** when you do. Find out first how the page says whether you
  have Premium (a probe signed in with Premium).
  - **Audit** (2026-10-17, from YouTube's help article "YouTube Premium benefits", answer
    6308116, computer and Android versions):

    | Benefit | On desktop web? | In StreamXR |
    |---|---|---|
    | **1080p Premium** (enhanced bitrate, 1080p uploads only) | yes, an extra Quality entry | **Done (0.91.0, works in the headset):** its own Quality row with the Diamond (red with Premium; purple and greyed out without) |
    | **Jump ahead** (to the point most viewers skip to) | yes (double-click, Ctrl + →) | **Done (0.92.3, works in the headset):** a button at the seek bar's end (Skip ad's spot) with the Diamond, shown while YouTube's own pill is up; clicking it clicks that pill |
    | Ad-free videos | yes | Already: no ads means nothing to skip |
    | Continue watching across devices | yes (account) | Already: YouTube's player resumes |
    | Queue | for everyone on desktop (Premium only on phones) | Not Premium here: its own item (Add to queue, below) |
    | Downloads (offline) | desktop has a Download button | Deferred: watching in VR needs the PC online anyway |
    | Background play, picture-in-picture, Smart downloads, On-the-go mode, Auto speed | phones only | Out |
    | Higher-quality audio (256 kbps music) | apps and TVs only | Out |
    | YouTube Music app, Premium badges, Co-Watch with Meet, Afterparties, smart devices | other apps | Out |
    | Early access to new features (experiments) | varies | Out: they come and go |
- [x] **Add to queue** (0.100.0 to 0.101.7, works in the headset: a button on cards, a Queue tab in Up Next with Clear and Save (to a new or existing playlist); desktop: for everyone, not Premium): queue a video from a card and
  play the queue in order. Find out first how the page's queue can be driven.

- [x] **Emoji button beside the live chat field** (1.0.3, works in the headset; 1.0.4: the
  stick turns the emoji pages, and tapping the field goes back to the letters, both work;
  small; the maintainer, 2026-11-10, with
  the Twitch shell work, docs/twitch.md S7): a button between the chat field and Send that
  opens the VR keyboard straight on its emoji page (the channel's member emojis first, as
  now). A generic option of the Info style's chat field (`input.emojiButton`), shared with
  Twitch.
- [ ] **Live chat polls** (1.0.46 shown, works; 1.0.47 shown at once, works; voting signed in (1.0.49: your vote marked, results shown, the poll kept after voting), to test; the maintainer, 2026-11-10, with the Twitch shell work,
  docs/twitch.md S4): a poll a streamer runs in YouTube's live chat, shown as live bars above
  the chat (the generic pinned-cards area, the same bars as community posts). **Audit
  YouTube's live chat polls first** (how they arrive in the chat data, their updates and
  results, whether voting is possible; add the findings to docs/youtube.md, "Live chat").

## Medium: new panels with scrolling or long text

- [x] ~~**Captions**~~ DONE (v0.77.0: a Captions button and menu (Off + tracks) on the controls
  panel; the lines YouTube shows on the page are read from its DOM and drawn in VR)
  - ~~Code: `youtube.captions()`, `youtube.setCaptions(track)`, `youtube.captionLines()`~~
  - Note: YouTube draws captions on the page, not into the video picture, so VR never sees
    them; StreamXR reads the lines as they appear (captions-overlay.js draws them).
- [x] **End screen** (0.98.0 to 0.98.2, works in the headset: an End screen tab in Up Next when it starts, panels coming back for it; with the autoplay countdown as a card above Autoplay)
  - Code: `youtubeContent.endScreen()`
  - VR idea: show the suggested videos and channel links when a video ends.
- [x] ~~**Description panel**~~ DONE (v0.29.0: "Description" tab: views · date, the text
  without its chapter list, scrolling; timestamps seek, YouTube video links open)
  - ~~Code: `youtubeContent.descriptionWithoutChapters()`, `youtubeContent.metadata()`~~
- [x] ~~**Transcript panel**~~ DONE (v0.29.0: "Transcript" tab when the video has one;
  loading spinner, current line highlighted and followed, click a line to seek)
  - ~~Code: `youtubeContent.transcript()`, `youtubeContent.hasTranscript()`~~
- [x] **Info cards** (0.97.0 to 0.97.4, work in the headset: the menu with thumbnails, the clickable teaser at the right time, greying,
  the panels coming back for a teaser: a Cards button on the controls panel,
  a menu of the video's cards, and each card's teaser above the button as its time comes)
  - Code: `youtubeContent.cards()`
  - VR idea: show the "i" cards (linked videos/playlists) at their times.

## Large

- [x] ~~**Comments**~~ DONE (v0.30.0: "Comments" tab of the Description panel: Top / Newest,
  scrolling with more loading near the end, replies opened under a comment, clickable times)
  - ~~Code: `youtubeContent.comments(sort)`, `replies(comment)`, `commentsInfo()`~~
  - v0.30.1: the creator's ❤ shows; like / dislike buttons (confirmed signed in).
  - Replies to replies (YouTube's newer nested threads): shown one step further in under their
    reply since 0.101.59 (they come inline with each reply; 0.101.58 looked for a token instead;
    works in the headset, the maintainer, 2026-10-30); to any depth since 0.101.60 (indent capped at
    3 levels; works in the headset, the maintainer, 2026-10-30); thread lines joining each reply to
    its comment since 0.101.61 (work in the headset); clicking a line folds the replies under it since
    0.101.62 (works in the headset, the maintainer, 2026-10-30).
- [x] **Commenting in VR** (large; the maintainer's picks, 2026-10-30; done, works in the headset): writing comments and
  replies with the VR keyboard, built in steps tested between:
  1. [x] Post a comment (0.101.56; works in the headset, the maintainer, 2026-10-30: posted, shown
     at the top with your name and avatar ("0 seconds ago", YouTube's own time), on YouTube too): an "Add a comment..." field at the bottom of the Comments panel (live
     chat's field); the VR keyboard types; Enter or Comment posts, no confirm; your comment shows
     at the top at once. (YouTube: `comment/create_comment` with the first comments page's
     `createCommentParams`, `docs/youtube.md`.)
  2. [x] Reply (0.101.57; works in the headset, the maintainer, 2026-10-30: Reply on comments and
     replies, "@name " on a reply's reply, x back to a new comment, on YouTube too): a Reply button on each comment switches the field to "Replying to @name" (an x
     cancels); the reply shows under its comment at once (`comment/create_comment_reply`, each
     comment's `createReplyParams`).
  3. [x] Edit or delete your own comments (0.101.63; in the headset: the ⋮, its menu and Delete work;
     Save said "Couldn't save": fixed in 0.101.66 (two false alarms in YouTube's answer; saves in the headset), and the edit shown
     in place since 0.101.67 (the layout cache kept the old text); all works in the headset, the
     maintainer, 2026-10-30): a "⋮" on your
     comments opens Edit (the text in the bottom field, "Editing your comment", Save) and Delete
     (YouTube's question first; its replies go too).
- [ ] **Live chat** (medium to large, read-only first): **phase 1 (reading) built in 0.79.0**,
  working in the headset since 0.79.1 (checked by the maintainer).
  - Code: `youtube-chat.js` (the views, the chat page, polling every 2 s; docs/youtube.md,
    "Live chat") and `provider/live-chat.js` (the panel; Info style's `chat` content). A
    finished stream's **chat replay** plays along with the video since 0.87.0 (to check):
    fetched ahead with `live_chat/get_live_chat_replay`, each message shown at its time in the
    video, following pauses and seeks.
  - Messages: text with emoji images, author with badges (moderator, member, verified),
    Super Chats / Stickers (coloured, with the amount), membership messages.
  - Decided (design-choices.md, 2026-10-16): a **right-side panel** from a Chat button on the
    right toolbar, shown only on live streams and chat replays; it **doesn't fade** with its
    toolbar (a generic registry option, no chat field in the shell). Newest at the bottom,
    auto-scrolling, with "jump to newest" after scrolling back; a replay follows the video
    time and seeks.
  - Phases: 1. **reading** (messages, badges, Super Chats / Stickers, memberships, the pinned
    message as a banner, member emojis inline: 0.79.0); 2. **reactions** (a row of reaction
    buttons along the panel's bottom, sent with `youtubeChat.react()`: 0.80.0, working in the
    headset; other viewers' floating reactions deferred, see "Deferred"); 3. **typing** with the existing VR keyboard, which
    gains an **emoji layer** (standard emojis plus the set the panel hands it: the channel's
    member emojis), and a **"Support on desktop"** button (paying stays out of VR): built in
    0.81.0, to check (a message field with Send; the keyboard's 😀 pages; Support opens a dialog
    pointing to YouTube's own window). Then **Top fans** (0.82.0, to check): your XP in a 👑
    pill at the right of the chat's tabs, opening the ranked list in the panel (your row at
    the bottom), and the top three's "#1" / "#2" / "#3" pills in the chat.
  - Then **every side panel movable** (left and right): a grab bar beside each side's toolbar,
    on the video side (0.85.0; a bar under the panel in 0.83.0, a toolbar button in 0.84.1). Moving one moves its whole side (toolbar and panels);
    No resizing. Built in 0.83.0 (works in the headset); since 0.84.0 a recenter keeps the moves
    (only the global reset puts them back).
- [x] ~~**Search**~~ DONE (v0.42.0: a "Search" chevron between Channel and Browse, Catalog
  style with a search field; v0.43.0: the in-VR keyboard, right controller's A)
  - ~~Code: `youtubeContent.search(query)`~~ (ads and the Shorts shelf are skipped)

## Also available (no plan yet)

- **Channel/owner details**: `youtubeContent.owner()`
- **Technical info**: `youtube.statsForNerds()` (codecs, resolution, bandwidth, buffer),
  `youtube.videoData()`, `youtube.loadedFraction()`. These could go in the VR Details panel.
- **YouTube's own 360° view angle**: `youtube.sphericalView()`, `youtube.setSphericalView()`

## Deferred

Left out for now by the maintainer; each can come back if there is demand for it.

- **Movies in Up Next** (the maintainer, 2026-10-18: deferred until YouTube allows its movies
  in VR). Why: YouTube's movies are copy-protected, the free ones too (`docs/youtube.md`,
  "Movies"), so they can't play in VR; polishing their cards would only lead to a movie that
  won't play. The plan, for when it comes back (seen by the maintainer in 0.66.1, signed in: a free movie rated
  PG-13 in Recommended). Two parts:
  - **Fix:** its card's grey line shows the movie's price ("Free") and rating ("PG-13")
    where a video shows its views and upload date: YouTube's movie items put those in the
    fields our parser reads as views / age. Read movies as their own kind and show what
    fits (e.g. the year, the rating, the price or "Free"), never price / rating in the
    views slot.
  - **Add:** a **Movie tag** on the card, beside the 2D / 180° / 360° tag (`cards.js`
    kinds): the Material Symbols **`movie`** icon (already in `symbols.js`) instead of
    text, in **yellow** (the maintainer's choice), so movies stand out from regular videos.
  - Code: the Up Next items (`youtubePage` recommendations, the card fields in
    `provider/cards.js`); check Browse and Search results show movies the same way.
- **Other viewers' floating reactions in the live chat** (medium; the maintainer, 2026-10-17)
  - What: the emojis that float up over YouTube's chat when viewers press the reaction
    buttons.
  - Why: they arrive as `emojiFountainDataEntity` entity updates (seen once, in probe 9)
    whose shape is unknown, and there's no stream known to send many of them to build
    and test against. Sending your own reactions works (0.80.0).
