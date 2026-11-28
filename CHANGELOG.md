# Changelog

What changed in each version of StreamXR (called "StreamVR" until 0.48, "YouTube VR for
SteamVR" until 0.34.0; older entries use the name and paths of their time). Newest first.
The format follows [Keep a Changelog](https://keepachangelog.com/); versions are the
`manifest.json` version. Developed in October and November 2026. Technical notes for
developers are in [ARCHITECTURE.md](ARCHITECTURE.md) and [docs/](docs/).

## Unreleased

### Added
- **Twitch's site files** (`src/sites/twitch/page/`, step 1 of the Twitch work: docs/twitch.md,
  "The site modules"): Twitch's data (GraphQL, saved queries, live updates), its player, its
  page and own buttons, its chat (IRC, history, badges, emotes, cheers, VOD replay), browsing
  and channels. Checked live against Twitch; loaded from 1.0.7 (development only, above).
- **StreamXR's website** (https://fauxxyt.github.io/StreamXR/): one page in `site/` that
  introduces StreamXR, with the store screenshots and links to the Chrome Web Store, the Steam
  Frame install and the repository; link previews, structured data and a sitemap so search
  engines can find it. Published by `.github/workflows/pages.yml` when `main` changes. Not
  part of the extension (no version bump; the store package doesn't include it). The README
  links to it. Its "Get started" holds the Steam Frame steps (switching to the SteamOS Beta
  first, as steps of their own) and the PC steps, and "Install on the Steam Frame" scrolls
  there; then a Quick troubleshooting (the README's, as questions), Questions (with the Skip
  Helper's install), and a last section pointing to the GitHub page for everything else.

### Changed
- **The Steam Frame installs from the Chrome Web Store** too, in the Frame's Chromium (README,
  "Right on the Steam Frame"; updates are automatic). The one-line download moved to the
  Frame's tips, for the Skip Helper, whose README steps now cover the PC and the Frame
  separately.

## 2.0.0

### Changed
- **The Twitch launch is StreamXR 2.0** (the maintainer, 2026-11-28): the version is now 2.0.0,
  and every text that said 1.1 says 2.0 (the README's "What's new in v2.0.0" and its "Jump to"
  link, the banner, the roadmap, PRIVACY.md, the store listing notes, the website). The
  toolbar's NEW badge is for updates from before 2.0.0 (`access.since`).
- The website has **Latest updates** (`#latest`, first in the top bar), right after the hero: the newest
  release's picture (`site/images/update-2-0.jpg`, the "StreamXR 2.0" art) beside its title,
  a few words, **See Twitch in VR** (a Twitch-purple button) and **What's new** (the README).
  A later release adds its own card above it.
- The website's top glow is **YouTube's red from the left and Twitch's purple from the right**,
  behind Latest updates and the hero (one glow instead of the red one in the middle). The
  Twitch section's label says "New in 2.0".
- The website's screenshots are **two sideways carousels**: "YouTube in VR" (its four), then
  "Twitch in VR" (its six) in the Twitch section. Swipe or scroll them sideways, or use the round
  arrow buttons beside each title (greyed out at either end); each card snaps into place.
- The website's top half is **reorganized to flow**: the hero, opened by a one-line **NEW pill** ("StreamXR 2.0:
  Twitch is here →", leading to Latest updates), then Latest updates (a small label over the
  release card), **Made for VR** (three cards in one row: Watch, Browse, Comfortable;
  the Twitch card's points moved to Twitch's row), then **See it in the headset** with one row
  per site: its name with a dot of its color, a line on what it does, and its carousel (YouTube,
  then Twitch with "New in 2.0"). `#twitch` now points to Twitch's row.
- The website's **link preview** (X, Reddit, Discord...) is the 2.0 art, cropped to 1200×630
  (`site/images/preview-2-0.jpg`; a new name, so the sites fetch it fresh), and the lower glows
  match the top: **red from the left, purple from the right** behind Quick troubleshooting and
  the closing call (which rises from the bottom).
- **Known issue, PC (SteamVR beta 2.19.5):** streaming to the Steam Frame from a PC, VR appears
  about 5 to 7 seconds after Enter VR (nearly instant on stable SteamVR 2.18.4 and in the Frame's
  own browser). It's SteamVR's session start, not StreamXR's: the README's known issues and the
  website's troubleshooting say so, with how to go back to stable SteamVR (docs/hardware.md).
- Everything tested on PCVR also works in the Steam Frame's own browser (SteamOS 0.5.11),
  animated emotes included (2026-11-28).
- **Docs say Twitch is built:** AGENTS.md and ARCHITECTURE.md list YouTube and Twitch (optional)
  as the supported sites, and docs/twitch.md no longer says "not built yet". "No VR button" (the
  README's troubleshooting and the website's) covers Twitch: turn it on first, then reload its
  tabs. The store listing lists a Twitch screenshot (`Store 6 - Twitch.png`, 1280×800).
- The Twitch screenshots' swear words are pixelated (the website's chat, typing, search and
  points pictures, and the store screenshot), so the store and the website stay family-friendly.

## 1.0.62

### Changed
- The public texts now say YouTube **and Twitch**, ready for the Twitch release (1.1.0): the
  extension's description ("YouTube and Twitch in VR: …", 131 characters), the README (intro,
  "What's new in v1.1.0", a Twitch section under "What you get", turning Twitch on in the
  install steps, the Sites row, privacy, known issues, the roadmap's Twitch item done, the
  developer sections), PRIVACY.md (Twitch only once you turn it on), the store listing
  (`docs/store-listing.md`: summary, description, single purpose, the twitch.tv and
  `scripting` justifications) and the website (`site/index.html`: title, link previews, a
  Twitch card, the install steps). The feature request form's example site is no longer
  Twitch.
- The website has a **Twitch section** ("New in 1.1", linked from the top bar): six headset
  screenshots (the chat, typing, channel points, Browse, Search, a channel; `site/images/twitch-*.jpg`,
  1280×720, re-encoded without the camera's metadata), and **Twitch's purple** (#9147FF) for
  that section's glow, label and frames and for the Twitch feature card.

## 1.0.61

### Changed
- **Turn off** under a turned-on site (Twitch) shows on the Dashboard only; the toolbar popup's
  row is just "Open Twitch" (the maintainer's choice: the popup is for opening sites quickly).

## 1.0.60

### Changed
- **Twitch is turned on by each user** (docs/design-choices.md, "Turning a site on"): twitch.tv
  is now an *optional* host permission, and StreamXR asks for `scripting`, so the update that
  brings Twitch installs quietly and nobody loses StreamXR while it waits for an OK. The Sites
  rows (toolbar popup, Dashboard) show **Turn on Twitch**, with a **New** chip the first time
  and a line saying Chrome will ask; Chrome's own question turns it on, then **Open Twitch**, a
  reminder to reload Twitch tabs already open, and **Turn off** under the row. The toolbar
  button shows **NEW** after the update that brings Twitch (set to 1.1.0), until the popup is
  opened.
- The background loads Twitch's scripts while it's allowed (`chrome.scripting`), built from
  manifest.json's own lists and Twitch's files (`src/sites/twitch/home/site.js`, `access`;
  checked identical to the old entries), and again after each update. manifest.json no longer
  lists twitch.tv or Twitch's scripts (the development-only entries since 1.0.7 are gone).
  New: `src/sites/home-sites.js` (the sites' entries for the background).

## 1.0.59

### Added
- Twitch (development only): **animated emotes, cheers and GIFs** in the chat, at a capped
  frame rate to spare the headset. Settings → Chat has **Animated emotes** and **Animate GIFs**
  (Twitch's own switches, saved where Twitch keeps them) and **Animation frame rate** (5, 10,
  15, 20 or 30 a second; 10 by default). The chat redraws at that rate only while a moving
  picture is on screen; a still emote stays still.
- The shell: `anim-images.js` decodes an animated GIF or WebP into its frames (the browser's
  ImageDecoder; at most 90 frames a picture, 60 pictures kept); a chat run can carry `anim` (its
  animated version), the chat content `animate: { fps }`, and a panel style `frameTick()` (a
  capped redraw). YouTube's chat sets none of it (checked pixel-identical).

### Changed
- The screen card (S15) and the muted stream beside the screen during ads (S17) are deferred
  (docs/twitch.md).

## 1.0.58

### Fixed
- Twitch (development only): unfollowing another channel said "Unfollowed" but didn't happen
  (and a follow could fail the same way): Twitch flips its button the moment it's pressed, and VR
  closed its hidden copy of the page right then, cancelling Twitch's request. VR now keeps it
  until Twitch itself confirms the change, and only Twitch's answer decides what the note says.

## 1.0.57

### Changed
- Twitch (development only): while the Channel panel follows or unfollows another channel
  (a few seconds), the panels don't fade away; and how it went shows as a floating note ("Now
  following Vinesauce", "Unfollowed Vinesauce", or "Couldn't follow …: try again"), seen even if
  the panels were hidden. Hiding the panels yourself never stopped a follow: it carries on in
  the background.

## 1.0.56

### Fixed
- Twitch (development only): following another channel still sometimes didn't take. If the
  presses don't change Twitch's button, VR now loads that channel's page once more and tries
  again, and asks Twitch afterwards whether it worked.
- Twitch: the Following panel kept its old lists after a follow or unfollow until VR was
  restarted. It now reads them again a moment after (from the Channel panel or the controls
  panel's Follow).

## 1.0.55

### Fixed
- Twitch (development only): following another channel from the Channel panel didn't happen
  (the button stayed at Follow): VR pressed Twitch's Follow button as soon as it appeared, before
  Twitch's page was ready to act on it. VR now gives it a moment and presses again if nothing
  changed (up to three times).

## 1.0.54

### Fixed
- Twitch (development only): following a **live** channel from the Channel panel switched the
  stream to that channel (its page starts its own stream) while the controls panel kept the old
  one's details, and following again from another stream didn't happen. VR now presses that
  channel's Follow button in a hidden copy of its page, so the stream you're watching isn't
  touched.

## 1.0.53

### Added
- Twitch (development only): **follow or unfollow any channel** from the Channel panel, not
  only the one playing (signed in): its Follow / Following button shows for any channel opened
  there (from chat, a card, Following …). Twitch's page moves to that channel's Videos page,
  where its own Follow button is pressed, while the stream you're watching plays on in Twitch's
  mini player. Unfollowing asks first, as before.

## 1.0.52

### Fixed
- Twitch (development only): a reward paid with **Bits** (Twitch's paid currency) showed in
  the Points menu as costing 0 points and could be pressed. It now shows its Bits price ("1,000
  Bits", "Paid with Bits: on Twitch only") and VR never redeems one.

## 1.0.51

### Changed
- Twitch (development only): the Points menu lists the channel's rewards as Twitch's popup
  does: switched-off ones are left out, and a greyed one says why under its title ("Paused
  right now", "Sold out", "Asks for text: redeem it on Twitch", "Not enough Goldwig").

## 1.0.50

### Added
- Twitch (development only): **redeeming a channel's reward** from the Points menu. A reward
  you can afford that asks for no text can be pressed: VR asks first ("Redeem Hydrate? It
  costs 5,000 Channel Points."), then presses Twitch's own buttons in its rewards popup, and a
  floating note says how it went ("Redeemed: Hydrate", or why not). A reward that asks for text
  says so and stays Twitch's page's for now (it's typed in Twitch's chat box).

## 1.0.49

### Fixed
- YouTube: voting in a live poll worked (YouTube counted it) but VR didn't show it: YouTube's
  answer has the results without marking your choice, so VR kept them hidden. VR now marks the
  choice you pressed and shows the results at once (no more voting in that poll).
- YouTube: a poll you've already voted in disappeared from VR (after reloading, YouTube sends
  it in another form, with its results apart). VR reads that form too: the question, the
  choices and their shares, kept up to date. Which choice was yours isn't sent by YouTube, so
  after a reload it isn't outlined.

## 1.0.48

### Changed
- YouTube: signed in, a live poll's shares stay hidden until you've voted, as on YouTube
  (signed out, where you can't vote, they show as before).

## 1.0.47

### Added
- YouTube: **voting in a live chat poll** (signed in): press a choice on the poll card to vote
  (YouTube's own vote request, as VR sends chat messages); your vote is outlined and the
  results follow. If YouTube refuses, a line under the question says so. Pressing the card
  outside the choices still folds it.
- The chat style's pinned cards: `vote: true` makes a card's choices pressable
  ('vote:<id>.<index>').

### Fixed
- YouTube: a poll already running when the chat opened didn't show until YouTube sent an
  update (often not until you could chat): the chat's views send it as a "poll banner", which
  VR skipped. It now shows at once.

## 1.0.46

### Added
- YouTube: a **live chat poll** shows as a card above the live chat (the same cards as
  Twitch's): its question, who asked, how long ago and the votes, each choice as a bar with
  its share once YouTube sends results (every few seconds), your own vote outlined. Tap it to
  fold it to a pill. It goes away when the streamer ends the poll. Voting stays on YouTube's
  page for now. Checked on real polls (docs/youtube.md, "Live chat polls").

## 1.0.45

### Added
- Twitch (development only): **chat text size**: Settings → Chat → **Text size** (Small,
  Default, Bigger, Biggest: Twitch's own setting, saved where Twitch keeps it). Names, messages,
  emotes, badges and the grey lines grow or shrink; the chat lays itself out again at once.
- Twitch: a **gear** at the chat's tab row opens Settings on its Chat tab.
- Twitch: a stream or video card's **channel picture** is a button of its own (Browse, More
  like this, Following): it opens that channel in the Channel panel instead of playing the
  stream.
- The shell: the chat content's `textScale` (chat.js `setScale`), Info's `headerButtons`
  (S9, 'head:<id>'), cards' `avatarAction` ('avatar:<n>'), and the Settings panel's
  `showTab(id)`. YouTube sets none of them (its chat and cards checked pixel-identical).

## 1.0.44

### Fixed
- A floating note clipped into the pill's popup (e.g. Settings) when that was open, both at
  the same depth in the same place. The note now rises above the popup while it's open (gliding
  as it opens and closes), and fades out while a controls-panel menu (Quality, Speed …) covers
  its place.

## 1.0.43

### Fixed
- Twitch (development only): the controls panel's viewer count ("12K watching") could stay
  the same for a whole stream. It now follows Twitch's own live updates for the stream (the
  ones Twitch's page uses, about every 30 seconds), with the 30-second re-read as before
  underneath.

## 1.0.42

### Added
- Twitch (development only): when the **bonus chest** comes up (signed in, on a live stream),
  a floating note says "Bonus ready: press to claim" for 12 seconds; pressing it claims the
  bonus (Twitch's own button). The Points button stays tonal until it's claimed. A channel
  going live takes the note's place first.

## 1.0.41

### Added
- **Floating notes** (S16): a site can raise a short note (`notes` in its state: a picture or
  icon, a line of text, a grey line, pressable or not) that floats above the controls panel,
  fading in and out. It shows while the panels are hidden and during ads too (not over the
  keyboard or behind a dialog) and keeps nothing from hiding; once the panels are up, pressing
  it calls the site's `note(id)`. New file `src/core/page/vr-panel/note-ui.js`. YouTube raises
  none (unchanged).

### Changed
- Twitch (development only): **"<channel> is live"** is now a floating note (the channel's
  picture, the stream's title and category; press it to open the stream) instead of the
  Live now button and its card.

## 1.0.40

### Fixed
- Twitch (development only): the Channel panel's Home tab kept its loading spinner forever on
  a channel with no videos (e.g. a chatter's, opened from the chat), under "No videos yet".

## 1.0.39

### Added
- Twitch (development only): pointing at someone's chat message (live or a replay) shows a
  **person button** beside Reply (or the replay's time): it opens the Channel panel on their
  channel.
- A theme can give the LIVE chip its own colour (`live` / `onLive`, tokens.js; default the
  brand colour, so YouTube's is unchanged: checked pixel-identical).

### Changed
- Twitch: the controls panel's **LIVE chip is Twitch's red** (`#E91916`) instead of Twitch
  Purple, as on Twitch's own badges.

## 1.0.38

### Changed
- Twitch (development only): an opened category in Browse shows an **All** pill (and the tag
  picked beside it), as Live Channels does, instead of its viewers and followers in grey by the
  chips; its tab now reads its name and how many watch ("Just Chatting · 1.2M watching").

## 1.0.37

### Fixed
- A card's title with a very long word (or none at all: titles written without spaces, like
  some Twitch streams' "🦑LIVE🦑DRAMA🦑…", or Japanese and Chinese titles) ran past its card into
  the next one. Such a word now breaks between its characters (`kit.wrap`, which every card,
  the hover card and Profile's featured card use; Info's rows too). Other titles draw as before
  (checked pixel-identical).

### Changed
- Twitch (development only): Browse's **Tags** chip shows a search icon instead of the
  dropdown chevron (it opens a search, not a menu). Dropdown chips can take an `icon`
  (catalog.js `choices`).

## 1.0.36

### Added
- Twitch (development only): **more of a channel's Videos and Clips**. The Channel panel's
  lists no longer stop at 30: on the last page, the next batch comes through Twitch's own page
  (as Browse's lists do: the page moves to the channel's Videos or Clips while the stream plays
  on in Twitch's mini player).
- Twitch: the About panel's Stream tab names the **extensions** a live stream uses, saying
  they work on Twitch's page only, not in VR.
- Twitch: **every category tag** in Browse: an **All tags** menu at the Categories pills row's
  right end lists them all (the pills show the first 16, plus the one picked from the menu).
- Twitch: a **tag search** on Live Channels and inside a category: the **Tags** chip turns the
  pills row into a field (the VR keyboard types into it) with Twitch's matching stream tags
  under it; picking one (or Filter) filters the list, shown as a pill (All clears it). A
  category filtered by a tag stays at its first 30.

## 1.0.35

### Added
- Twitch (development only): **the top supporters' line** at the top of the chat, as on
  Twitch: the channel's top 3 gift givers, then its top 3 cheerers (Bits), taking turns every
  10 seconds, each with their picture ringed in gold, silver or bronze and their score; long
  names are cut evenly so all three fit on one line. Read again every 5 minutes. **Settings →
  Chat → Top supporters line** hides it (StreamXR's own setting, on by default).
- The chat content can show a strip of ranked people above the banner (S5: `strip` in info.js,
  drawn by chat.js); YouTube's chat is unchanged (checked pixel-identical).

## 1.0.34

### Changed
- Twitch (development only): **a folded card above the chat is now a pill**: its icon, a
  short label ("Prediction · 1:42", "Level 2 · 2:15", "782K / 1M") and a chevron. The pills
  share one row above the open cards; when they don't fit, the labels shorten to the time left
  or the percentage (then icons only) before wrapping. A goal's or hype train's progress stays
  as a thin line along its pill; tapping a pill opens its card again.
- The chat style's pinned cards: a folded card draws as a pill (`pill`, `pillShort`) in a
  shared row instead of a one-line tile.

## 1.0.33

### Changed
- Twitch (development only): **every card above the chat folds** (poll, prediction, hype
  train, goals): tap one to fold it to its header line (its title, time left or numbers, a
  chevron) and again to unfold it, so more of the chat shows. A folded goal or hype train
  keeps its progress as a thin line along the card's bottom. Your choice is remembered for
  each kind of card on every channel (`streamxr.twPinnedFolded`); goals start folded.
- The chat style's pinned cards: `open: false` on a `toggle` card now folds it to its header
  line (it hid only the choices before).

## 1.0.32

### Added
- Twitch (development only): **cards above the live chat** for what's happening on the
  channel:
  - the **poll**: its time left, votes, and each choice as a bar with its share;
  - the **prediction**: its time left, "Locked" while waiting, or its result for two minutes
    (the winner ticked and outlined), with the outcomes as blue and pink bars and their points;
  - the **hype train**: its level, time left, and a bar to the next level;
  - the channel's **goals** (followers, subs): how far along, with a bar.
  Tapping a poll or prediction shows or hides its choices. Voting and predicting stay on
  Twitch's page. The cards are read again a moment after each of Twitch's live updates about
  them, and every 30 seconds anyway.
- The chat content can show pinned cards under the banner (S4: `pinned` in info.js, drawn by
  chat.js), and the poll bars are now shared (`kit.choiceBars`); YouTube's Profile posts and
  chat are unchanged (checked pixel-identical). Three icons added: Emoji Events, Train, Ballot.

## 1.0.31

### Added
- Twitch (development only): **Points** on the controls panel (signed in, on a live stream):
  your channel points as the button's label, tonal while the bonus chest waits. Its menu shows
  the balance (in the channel's own name for its points), **Claim bonus** (pressing Twitch's own
  button), your watch streak on this channel, drops in progress for the stream's game (minutes
  watched, with a progress bar) and the channel's rewards with their costs, dimmed when you
  can't afford them. Rewards are only listed: redeeming them stays on Twitch's page. Read again
  every minute, when the menu opens and after a claim.
- Menus can have header rows, rows only to read, text at a row's right end, a progress bar and
  a small picture per row (S13, `popups-ui.js`); YouTube's menus are unchanged (checked
  pixel-identical). Two icons added: Toll and Redeem (Material Symbols).

## 1.0.30

### Added
- Twitch (development only): **"<channel> is live"**. While you're signed in, VR checks every
  minute which followed channels are live; one that has just gone live gets a **Live now**
  button on the controls panel for 12 seconds, with its stream's card floating above it ("X is
  live"); pressing either opens the stream. The first check is only the starting point (no
  notes for channels already live when VR starts); several queue up; the channel playing
  gets none. It uses a site button's teaser until the shell has notes of its own (S16).

## 1.0.29

### Added
- Twitch (development only): **Settings → Chat**: Hide filtered messages (Twitch's chat
  filters) and its four kinds (Discrimination, Sexually explicit language, Hostility,
  Profanity; faded while it's off), Replies in chat (Expanded / Minimum), Timestamps,
  Readable name colors, GIFs in chat. VR starts from Twitch's own settings and saves changes
  back where Twitch keeps them (`localStorage` `chatSettings`, `gifsEnabled`), so Twitch's page
  shows them next time; readable name colors are StreamXR's own (Twitch's is an account
  setting). The chat follows them at once: filtered messages left out (by Twitch's own
  `flags`), "Replying to" only on replies to you and yours at Minimum, the time before each
  name, names in their own color, a GIF shown as its words.
- Not yet (each needs more than a setting): the chat text size, animated emotes and GIFs,
  message effects, the leaderboard line.

## 1.0.28

### Added
- Twitch (development only): **Following** (signed in), right of the video: **Live** (your
  followed channels streaming now), **Videos** (their newest videos), **Categories** (the ones
  you follow that are live), **Channels** (the channels you follow, the newest first: opens one
  in the Channel panel) and **Notifications** (the bell's list, unread ones marked "New"; one
  leading to a Twitch page opens it). Read with Twitch's own saved queries (checked signed in;
  `ChannelFollows` added to the table) and refreshed after a minute.
- The Channel panel can show another channel picked elsewhere (`openChannel`).

## 1.0.27

### Added
- Twitch (development only): **More like this** (step 6, first part), right of the video:
  on a live stream, "Viewers also watch" (Twitch's own recommendations for the channel, read
  from its side menu, which the page fetches anyway) and "More in <category>" (the category's
  live streams by viewers); on a VOD or a clip, "More from <channel>" (its other videos). A card
  opens it. Backlog: `docs/features/twitch-more-following.md`.

## 1.0.26

### Added
- Twitch (development only): **the vertical pages in Browse**: Games, IRL, Music & DJs,
  Creative and Esports as tabs, each with its shelves as pills ("Recommended IRL Categories",
  "Just Chatting", "ASMR" …): box art for a shelf of categories (opening one), stream cards for
  the others. Only Twitch's own page gets them, so it opens the vertical through its own link
  (the stream playing on in its mini player) and VR reads what the page shows; read again after
  5 minutes. The page now does one thing at a time for VR (a vertical, a "load more").

## 1.0.25

### Added
- Twitch (development only): **"load more" in Browse.** On a list's last page, the next
  batch comes through Twitch's own page (as decided: pages after the first need Twitch's token,
  which StreamXR never makes or copies): the page moves to that list (the stream keeps playing
  in Twitch's mini player) and its list's own "load more" runs, so Twitch makes the request;
  VR adds what's new. Works for Categories, Live Channels (with a tag too) and a category,
  with any sort; with a language chosen, or a category tag, the list stays at its first 30.
  StreamXR's watch on the page's answers now starts when the page loads.

## 1.0.24

### Changed
- A card's pills that don't all fit **show the last one cut at the edge** at rest (like a long
  line of text), instead of leaving it out until the card is pointed at (shell, `kit.js`).
  YouTube's cards are unchanged (same pixels).

## 1.0.23

### Changed
- **A card's small pills scroll while it's pointed at** (shell, `kit.js`), as a long grey line
  does, instead of the ones that don't fit staying hidden: Twitch's stream tags on Browse's
  cards. Cards not pointed at draw as before (same pixels; YouTube's cards have no pills).

## 1.0.22

### Added
- Twitch (development only): **Browse and Search** (step 5).
  - **Browse** (right of the video): **Categories** as box-art cards with Twitch's category tags
    as pills; opening one adds a tab with its name and its live streams (its viewers and
    followers in the note); **Live Channels** across Twitch. Both stream lists have **Sort**
    (Recommended, Viewers high / low, Recently started) and **Language** dropdowns. Stream
    cards: preview, LIVE, viewers, the channel's picture, the tags as small pills.
  - **Search** (the bar above the video): Twitch's suggestions while typing (a live channel
    marked ●; a channel opens it, a category opens it in Browse), then results as Channels /
    Categories / Videos tabs.
  - The About panel's **category and tags are links**: the category opens in Browse, a tag
    opens Live Channels filtered by it.
  - Each list shows its first 30; "load more" through Twitch's page and the vertical pages
    (Games, IRL …) come next. Backlog: `docs/features/twitch-browse-search.md`.

## 1.0.21

### Changed
- Twitch (development only): About → Channel reads the **channel panels' Markdown** as text:
  headings in bold, list items as bullets, links as their words, bold and italics without
  their marks, blank text skipped. A panel without a title takes its text's first heading as
  its title ("Follow us on Twitter!"), else its link's name ("Subscribe" for Twitch's
  subscribe page, "Shop (Mega64)" for a shop site, "Donate (Streamlabs)", "Patreon"); a
  panel's link shows short under it ("patreon.com/mega64").

## 1.0.20

### Changed
- Twitch (development only): About → Channel: a panel whose title is only in its picture is
  captioned by its link's site in words ("Discord", "X") instead of its address, and donation
  sites (Streamlabs, StreamElements, PayPal, Ko-fi …) as "Donate (Streamlabs)"; a panel with
  only text shows it without a made-up "Panel 3" title.

## 1.0.19

### Changed
- Twitch (development only): the About panel's **Channel tab is in titled sections** ("About
  <name>", Goals, Coming up, Links, and each of the channel's panels) with **bold titles**; a
  panel whose title is only in its picture (which VR can't draw) is captioned by its link's
  site, else "Panel 3".

### Added
- **Bold headings in a text page** (shell): Info's `text` content takes optional `headings`
  (`[{ start, length }]`). YouTube's Description is unchanged (same pixels).

## 1.0.18

### Added
- Twitch (development only): **the About and Channel panels** (step 4), left of the video.
  - **About**: a **Stream** tab (viewers, uptime, title, category, tags, content labels, start
    time; an offline channel's last stream; a VOD's views, date, length and kind) with the
    channels **streaming together** as tiles you can open; **Chapters** on a VOD (rows that jump
    there); a **Channel** tab (description, followers, team, goals, the schedule, links, its
    panels' text). The title on the controls panel opens it.
  - **Channel**: banner, picture, name, partner badge, followers, **Follow** (the channel
    playing), and tabs Home (live now or the latest video), Videos (Past broadcasts /
    Highlights / Uploads), Clips (24 hours … All time; a clip plays as just the clip),
    Schedule and About. The channel name on the controls panel opens it.
  - Backlog: `docs/features/twitch-about-channel.md`.
- **People tiles in a text page** (shell, S12): Info's `text` content takes optional `people`
  (small round-picture tiles after the text, `person:<i>`). YouTube's Description is unchanged
  (same pixels).
- The open test items for Twitch are listed in `docs/known-issues.md` ("Not verified yet").

## 1.0.17

### Fixed
- **A side panel's menu while the keyboard is up** (shell): every floating menu was hidden, and
  couldn't be pointed at, while the VR keyboard was up, so Twitch chat's "!" Commands list
  never showed while typing (1.0.16's workaround only helped when the keyboard had come up by
  itself). Now only the controls panel's menus (Quality, Speed …), which sit where the keyboard
  goes, are hidden; a side panel's menu rises from its panel as usual, and the keyboard stays
  up. YouTube's panel menus can show with the keyboard up too (showing the keyboard still
  closes any open menu, as before).

## 1.0.16

### Fixed
- Twitch (development only): the chat's **"!" button did nothing while the keyboard was up**
  (menus don't show over the keyboard): it now puts the keyboard away and opens the list.
- Twitch: **slow mode wasn't shown.** The chat's rules (followers-only, emote-only, slow mode)
  now sit on a line over the field instead of in its placeholder (which disappears while you
  type), all of them at once; after you send in slow mode the line counts down ("you can send
  again in 0:24") and Send waits.

### Added
- Shell: the line over a chat or comment field can be **informative only** (`context.close:
  false`: no x). YouTube's reply line is unchanged (same pixels).

## 1.0.15

### Fixed
- Twitch (development only): **the chat's rules.** A followers-only chat you can't write in
  yet showed the field anyway, and sending just failed. Now the chat follows Twitch's room
  state: **followers-only** says to follow (Follow is under the video) and, when the channel
  asks for a follow of some minutes, counts down from when you followed; **subscribers-only**
  says to subscribe on Twitch; **emote-only** and **slow mode** show as the field's hint.
  Moderators, VIPs and the broadcaster aren't held by them.

## 1.0.14

### Added
- Twitch (development only): **writing in the Chat panel** (signed in; the rest of step 3).
  - The **message field**: a tap brings up the VR keyboard, Enter or Send posts. Your message
    shows in the list right away (Twitch doesn't send it back). "/me" posts an action; other
    "/" commands say "Not in VR". If Twitch refuses a message, the field says "Not sent" and
    Twitch's reason shows in the chat.
  - The **😀 button** opens the keyboard on your emotes (the channel's first); an emote goes in
    as its word and shows as its picture.
  - **Reply** on a pointed-at message: "Replying to @name" over the field, with an x.
  - The **"!" button**: the channel's chat commands, from the stream title, the ones chat uses
    (those a bot answered first) and the About panels, each saying where it came from. A tap
    sends it, or puts it in the field when people usually write more after it.
  - **Leave Raid** on the raid card presses Twitch's own button (greyed when it can't be found).
  - Signed out, a line under the chat says to sign in to Twitch to chat.
- **A site's own buttons beside the chat field** (shell, S19): `input.buttons`. YouTube's chat
  is unchanged (same pixels).

## 1.0.13

### Added
- Twitch (development only): **the Chat panel, reading** (step 3 of the Twitch work; sending
  comes next). On the right, staying up while you watch:
  - **Live chat** (a channel's, live or offline) over Twitch's chat socket, with the last 50
    messages first when you're signed in; names in their colors (too-dark ones lightened),
    badges, emotes, GIFs (still), cheer pictures; "Replying to @name: …" and "First message"
    lines; subs, gifts, raids, announcements, watch streaks and Highlighted messages as
    cards; deleted, timed-out and banned messages say so; Twitch's notices (slow mode …);
    your blocked users' messages left out; the **pinned message** on top, kept up to date;
    a raid this channel makes as a card with its countdown. Scrolling back pauses the list.
  - A VOD's **chat replay** (past broadcasts, highlights) following the video; pointing at a
    message shows its time, a button that jumps the video there.
  - Backlog: `docs/features/twitch-chat.md`.
- **Chat rows without a picture** (shell, S18): a chat item with `avatar: false` has no
  picture column. YouTube's chat is unchanged (same pixels).

## 1.0.12

### Changed
- Twitch (development only): **a clip plays as just the clip.** It still comes from the clip's
  VOD (a clip's own video can't be drawn), but the controls panel now shows only the clip: its
  title, "A clip from: <VOD title>", a seek bar of the clip's length (seeking and the stick
  stay inside it), a pause at its end, and Play there plays it again. If the VOD opens
  somewhere else, VR moves it to the clip's start. "Play the clip" on a clip page opened again.
- Twitch: Settings' **Playback** tab (Low latency) shows on live streams only: Twitch has no
  such setting for a VOD (switching it there only saved it for the next stream).

## 1.0.11

### Changed
- Twitch (development only): **a clip plays in VR by itself**: opening a clip page in VR
  moves to the clip's VOD at the clip's moment (a clip's own video can't be drawn), the info
  line starts with "Clip: <title>", and VR pauses where the clip ends ("End of the clip: Play
  keeps watching the video"). "Watch in the video" stays for a clip page opened again.

## 1.0.10

### Changed
- **A long info line scrolls** on the controls panel (the line under the title), the way a
  long title does, instead of being cut off with "…": e.g. Twitch's content warning, or a long
  reason YouTube gives for not playing a video. A line that fits draws exactly as before
  (checked against 1.0.9: same pixels).

### Fixed
- Twitch (development only): **Unfollow's question** confirms in Twitch Purple instead of red.
- Twitch: VR's **Low latency** switch now matches Twitch's own: it reads Twitch's saved
  setting and changes it by pressing the switch in Twitch's player menu (it used to change only
  the player, so Twitch's menu still showed the old value).

## 1.0.9

### Changed
- **StreamXR no longer wraps the page's console.** Its own warnings go through a small
  logger (`src/core/page/log.js`, `ns.log.warn` / `ns.log.error`, loaded first), which keeps
  the recent ones for the popup's Details as before. So Chrome's Errors page for the extension
  stops listing the site's own warnings (Twitch's player logs many; YouTube's some) as
  StreamXR's, and DevTools links each warning to its real source. About 90 warnings in 27
  files moved over; nothing changes on screen.

## 1.0.8

### Fixed
- **The "Watch in VR" popup from Twitch's player button** (development only) was covered by
  Twitch's own layers inside the player: it now floats over the button instead. The popup
  gained a generic `above` option for that (`src/streamxr/ui/panel.js`); YouTube's popups are
  unchanged.

## 1.0.7

### Added
- **Twitch in VR, first step** (step 2 of the Twitch work: docs/twitch.md, "Build order";
  **development only, not for release**: `manifest.json` lists `www.twitch.tv` as a plain host
  permission so it can be tested, until the permission decision in docs/whats-left.md).
  - Twitch's provider (`src/sites/twitch/page/provider/`): live streams and VODs on the cinema
    screen with the controls panel: Play / Pause, the seek bar with chapters and seek previews,
    -10 s / +10 s on VODs (greyed on live streams, which can't be rewound), Quality with Auto,
    Speed on VODs (greyed on live), Volume, the LIVE chip, the title, the info line (category,
    viewers and uptime; on a VOD views, date and category), the channel with its partner badge
    and followers, and **Follow** through Twitch's own button (Unfollow asks first).
  - Ads: Twitch's countdown and label in place of the seek bar ("Ad 1 of 2 · 0:27"); a display
    ad on the page is mentioned in the info line.
  - Screens Twitch won't play past: a **content warning** (its labels, Start watching / Go
    home), a stream or video for **subscribers only**, an **offline** channel (its offline
    banner, the last stream, Watch the latest video), and a **clip** (its picture; Watch in the
    video plays its VOD from that moment, since a clip's own video can't be drawn).
  - **Raids:** the countdown in the info line; VR follows when Twitch's page moves on.
  - Settings with Twitch's Playback tab (**Low latency**), the "Twitch" and "Material 3" color
    themes, Twitch's logo while nothing plays.
  - The VR button in Twitch's player and its top bar; Twitch on StreamXR Home and the
    toolbar popup.
  - Twitch's site files gained a VOD's seek previews, a clip's details, restrictions and the logo.

## 1.0.6

### Added
- **Box-art cards, dropdown chips and richer cards in the shell** (generic options, steps
  S10 and S11 of the Twitch work: docs/twitch.md). Nothing changes on YouTube (it uses none
  of them). The Catalog style gets a **portrait card layout** (3:4 pictures, e.g. a game's
  box art: `shape: 'portrait'`, 4 × 2 cards on a wide panel) and **dropdown chips** at the
  right end of its pills row (`choices`: e.g. a sort and a language, each opening a menu
  under it), with the filter pills sliding to their left. Any card can show a **small
  avatar** left of its title (`avatar`, e.g. the channel) and a grey line of **small tag
  pills** (`lines: [{ pills }]`).

## 1.0.5

### Added
- **Chat replies and card buttons in the shell** (generic options, steps S2 and S3 of the
  Twitch work: docs/twitch.md). Nothing changes on YouTube (it uses none of them); Twitch's
  chat will. A chat message can carry a **context line** above it ("Replying to @name: …"),
  and **actions** (e.g. Reply) shown as small buttons while the message is pointed at; the
  chat's message field gets the **"Replying to" row with an ×** that the comments field has
  (one shared drawing). A highlighted card can carry a **button** (e.g. "Leave Raid") and a
  **progress bar** along its bottom (e.g. a countdown). The rows' buttons never take clicks
  from "jump to newest".

## 1.0.4

### Added
- **The stick turns the keyboard's emoji pages**: pointing at the VR keyboard while it shows
  emojis, stick left / right goes to the page before / after (as its ‹ / › keys; the stick's
  icon changes to the pages one), as it does on panels with page arrows.

### Fixed
- **Tapping the live chat's field goes back to the letters** when the keyboard was on its
  emoji page (from the 😀 button); before, the tap did nothing visible (YouTube).

## 1.0.3

### Added
- **An emoji button beside the live chat field** (YouTube; a shell option, the third step of
  the Twitch work: docs/twitch.md, S7). A round 😀 button between the message field and Send
  starts typing with the VR keyboard open on its emoji page (the channel's member emojis
  first, then the standard ones), so an emoji is two presses away. Any panel's chat field can
  have it (the Info style's `input.emojiButton`); the keyboard can now be opened on a given
  page (`host.typeInto(true, { page: 'emoji' })`).

## 1.0.2

### Fixed
- **A chat message that changes is redrawn as it is now** (a shell change, the second step
  of the Twitch work: docs/twitch.md, S1). The chat list kept each message's layout by its
  id and never noticed a change, so a message replaced in place (e.g. by "message deleted")
  kept its old text and height. The layout is now made again when the message's words and
  pictures (`runs`), kind or sticker change, or when the site bumps an optional `rev`.
  YouTube's live chat draws exactly as before (checked: same pixels, first draw and
  redraws; works in the headset).

## 1.0.1

### Changed
- **The controls panel greys out what the site can't offer now** (a shell change for every
  site, the first step of the Twitch work: docs/twitch.md, S14). On a live stream that can't
  be rewound, **-10 s / +10 s are greyed** and **the stick no longer seeks** (they looked
  active but couldn't seek; the seek bar was already disabled). A site can also grey Speed
  (by listing one speed or none), Quality or Volume (a `null` state); YouTube offers all
  three, so they look as before. A menu whose button goes grey closes. Works in the headset
  on YouTube (videos, live streams with and without rewinding).
- The controls panel's site actions (seeking, quality, speed, volume, mute, skip ad,
  previous / next) are optional for a site: a missing one does nothing instead of failing.

## 1.0.0

The first release on the [Chrome Web Store](https://chromewebstore.google.com/detail/streamxr/oddgidbdfeehaldomogopedpogcdomnd):
StreamXR 0.103.0, packaged for the store, with a layer audit ahead of Twitch and barebones
mode.

### Added (language)
- **A card's long line scrolls while you point at it:** "1.2M visualizaciones · Transmitido
  hace 2 horas" didn't fit a card, so the date was cut off. Pointed at, a grey line too long
  for its card now waits 1 s, slides to its end (60 px/s), rests 1.5 s and starts over, like
  the controls panel's title; other cards keep it cut at a word (`kit.js` drawCard; the
  styles that draw cards keep redrawing while it moves: `kit.scrolling()`).
- **Choose the language outside VR:** a 🌐 picker in the site's "Watch in VR" popup, the
  toolbar popup and the StreamXR Dashboard (`src/streamxr/ui/language-picker.js`, new). Until
  now the language could only be changed in VR (Settings → Language), so a language you
  can't read left the desktop popups stuck in it (seen in Spanish, 2026-11-07). The browser's
  language first, then each language named in itself ("English", "Español"); the same
  remembered choice as VR's, and VR now re-reads it each time it starts (`xr-session.js`).

### Changed
- **The extension's description** (what the store shows under the name): "Watch YouTube in
  VR: 360° and VR180 videos around you, the rest on a cinema screen. Runs on the Steam Frame
  and SteamVR headsets." (130 characters; the store allows 132.)
- **Layer audit** (core / StreamXR / sites; `docs/Future-Plans.md`, "Done"):
  - **Through the video** moved out of the core's Appearance tab into StreamXR
    (`cinema-options.js` `throughVideo()`); the core's Passthrough section has a generic slot
    for it, `addPassthroughRows`. Same place on screen, same remembered value
    (`passthroughVideo`); its strings moved from the core's table to StreamXR's
    (`cinema.throughVideo`, `cinema.solid`, `cinema.seeThrough`).
  - **Shared helpers left YouTube's folder:** `compactNumber` and `timeAgo` are now
    `ns.i18n`'s (timeAgo in the interface language: "hace 3 días" in Spanish, through the
    browser's `Intl`); `kindFromText` (VR180 / 360° from a title) is `ns.formats`'; YouTube's
    copy of `parseClock` is the kit's. `youtube-data.js` keeps its names, pointing at them.
  - **The cubemap format's name** no longer names a site: `360° cubemap ("mesh")`.
  - **A video's views and dates are the shell's words, from a site's plain values,** so every
    site's cards speak the interface language (Twitch will give numbers, the shell the words):
    the card kit's `viewsText(count, live)` and `agoText({ n, unit, how })` (`kit.js`; the
    words in the core's table: `card.views`, `card.watching`, `card.streamed`,
    `card.premiered`; Spanish "1.2M vistas · hace 3 días", "Transmitido hace 2
    horas"). YouTube turns its own English texts into those values (`youtube-data.js`
    `viewsValue` / `agoValue`, `localViews` / `localAgo`; `cards.js` `statsOf` for every
    card, a playlist's videos and a channel's featured one), and shows anything else ("No
    views", "Scheduled for …", another YouTube language) as written. The controls panel's
    line under the title and the Description panel's header use the same words (their number
    and date in the interface language too). The items keep YouTube's own texts for what reads
    them (`youtube-channel.js` tells live videos by "watching").
  - **The controls panel's date fell back to YouTube's English** ("3 days ago") on regular
    videos when YouTube's data had no publish date (seen in Spanish, 2026-11-06; live streams
    were fine): that text is now put into the interface language too (`youtube-data.js`
    `localAgo`, through the new `ns.i18n.ago(n, unit)`; "Streamed …" / "Premiered …" stay
    as YouTube wrote them).
  - **Spanish: "En vivo"** instead of Spain's "En directo" (the LIVE label, Explore's and the
    Channel panel's tabs, Live chat), as Latin America and YouTube's Latin American Spanish
    say it; and "vistas" instead of Spain's "visualizaciones" (a video's views, a channel's
    total), shorter too, so a card's line fits more often.

### Added
- **The README installs from the Chrome Web Store** on a PC (updates are automatic), with a
  note for moving from a downloaded copy (settings stay: they're in youtube.com's
  localStorage). The Skip Helper isn't on the store: it's still loaded unpacked, from the
  release's source zip. The Steam Frame keeps its one-line install for now.
- **`PRIVACY.md`:** StreamXR's privacy policy, for the store listing's privacy policy link
  (the README's "Your privacy" section, as a page of its own).
- **The store package** is built from `develop` (committed files only) with only what the extension needs
  (`manifest.json`, `src/`, `icons/`, `third_party/`, `LICENSE`): see CONTRIBUTING.md,
  "Releasing".

## 0.103.0

The release of everything since 0.102.0 (0.102.1 to 0.102.11, below): StreamXR runs right on
the Steam Frame's own browser (with plain install steps), smoother panel text with Text
sharpness, Passthrough switched on and off in VR with its Strength, one-click Enter VR on the
Frame, and Copy details showing pixel density, WebXR layers and how the last session ended.
Plus, new in this version:

### Added (works in the headset, 2026-11-06)
- **Through the video** (Settings → Appearance, under Passthrough's Strength): how much of the
  room shows through the cinema screen itself, from **Solid** (0%, the default: a clear
  picture) to **See-through** (100%, as much as around it). Until now the video left the
  frame's alpha alone, so in passthrough the room showed through it at the Strength. The
  cinema screen now sets the frame's alpha where it's drawn (`blendColor` with
  `CONSTANT_ALPHA`, `cinema-screen.js` `setFrameAlpha`, from `xr-session.js` each frame);
  360° and VR180 videos were already solid. Remembered (`passthroughVideo`); the global reset
  puts it back to solid. Checked in WebGL: a frame cleared to 40% alpha reads 100% / 70% / 40%
  under the video at 0% / 50% / 100%.

### Fixed (work in the headset, 2026-11-06)
- **Panels and buttons over the video let the room through in passthrough** (at the
  Strength, as if through the video): drawn with straight alpha blending, a glass panel
  lowered the frame's alpha wherever it was, even over the solid video. Everything blended
  (panels, keyboard, toolbars, lasers, controller icons and models, captions, the pause
  symbol) now uses `blendFuncSeparate(SRC_ALPHA, ONE_MINUS_SRC_ALPHA, ONE,
  ONE_MINUS_SRC_ALPHA)`: the frame's alpha only ever rises. No change without passthrough.
- **The search results panel cut into the Settings panel** with both open: Settings rises in
  the controls panel's plane, tilted back to face you from below, so its top edge ends up
  farther than D, where the results were. The results panel now sits just behind that edge
  (its farthest point plus 24 dp, at least D), scaled up by the same ratio so it looks the
  same size (`vr-panel.js` relayout). The search bar needs no change: its suggestions don't
  clash with Settings.

### Docs
- README: What's new rewritten for v0.103.0 (with a "Smaller changes" line), with Through the
  video in its passthrough line and in Make it yours; the early access note says version 0.103.
  `design-choices.md` (the results panel's depth), `hardware.md` and `Spatial-Layout.md`.

## 0.102.11

### Fixed (works in the headset, 2026-11-06)
- **The retry after the Frame closes a new session (0.102.10) failed** with "Couldn't start
  VR: NotSupportedError: The specified session configuration is not supported" (and Quick
  troubleshooting's "another tab or app is already in VR"): asked at once, the closed session
  was still shutting down. StreamXR now asks again after short waits (0.3, 0.5, 0.7, 0.9 and
  1.1 s: 3.5 s in all, inside the 5 s a click counts for), going on while the answer is
  NotSupportedError or another quick close. If every try fails, the popup says "the headset
  closed VR right away. Click Enter VR again." instead of the NotSupportedError.

### Docs
- Checked on the Steam Frame's own browser (2026-11-06): 4K 60 fps plays well, 8K stutters a
  little (the README's known issues: pick 4K there); Text sharpness stays at 50% by default
  (the best at 3408). `hardware.md`, `whats-left.md`, `design-choices.md`.
- **README, Right on the Steam Frame, in plain steps:** two lines to copy into Konsole (update
  Chromium; download and unpack the latest StreamXR into Downloads → StreamXR, which also
  updates it later) instead of finding and unpacking the archive by hand. The download line
  fetches `main`'s source archive from GitHub (`archive/refs/heads/main.tar.gz`), which is
  always the latest release, since `main` only takes merges at a release. Tips under the
  steps: right-click on the Frame's desktop is a click of the right stick (Konsole's Paste is
  there too), and Load unpacked only shows folders, not `.zip` / `.tar.gz` files. Chromium is
  installed or updated through **Discover** (the Frame's app store) first, with a Konsole line
  (`flatpak install -y --or-update flathub org.chromium.Chromium`) as the other way, in the
  tips. A clarity pass: SteamOS 0.5.7 is on the Beta update channel for now; the code block's
  copy button; confirming the folder in Load unpacked's window; where the VR button is; that
  entering VR can take a second or two; the exact paths: System → Beta Participation → System
  Update Channel → Beta, and the Steam button in VR for Chromium's VR video settings.

## 0.102.10

### Fixed (to check)
- **Enter VR needed two clicks on YouTube in the Steam Frame's own browser** (every VR entry
  after the page's first): Copy details' `lastEnd` (0.102.9) showed the browser or headset
  closing the new session after 0 frames and 0.4 s, not StreamXR. StreamXR now asks once
  more at once when a session closes before its first frame, while the click still counts
  (`navigator.userActivation`); if that's refused too, the popup stays open and says "the
  headset closed VR right away. Click Enter VR again." (`vr.endedAtOnce`). To make that
  work, `xrSession.start()` now resolves only once the headset asks for its first frame,
  so the popup (and the Dashboard's Test VR) say VR started only once it really has. A
  session StreamXR itself ended before its first frame (Exit VR) isn't asked again.

### Docs
- README, Right on the Steam Frame: a step to set Chromium's per-eye resolution (the Frame's
  VR video settings) to the maximum, 3408, for sharp text (1728 by default; 2640 still
  shimmers). `hardware.md` and `whats-left.md` record it.

## 0.102.9

### Fixed (to check)
- **Enter VR still needed two clicks on YouTube in the Steam Frame's own browser** (not on
  the Dashboard): Copy details after the first click showed the session started (`lastStart`
  ok) but ended before its first full frame (no `headset` noted), with no message. One
  suspect: a failed upload of the video's first frame ended VR at once, and its message was
  lost with the popup already closed (the Dashboard has no video). A failed upload is now
  tried again on the next frames, and ends VR only after about a second of failures (a
  refused, cross-origin frame still ends it at once); the first failure is logged.

### Added
- **Copy details' `lastEnd`:** how the last VR session ended: `why` (Exit VR in VR, Exit VR
  from the page, a video frame error, or "ended by the browser or headset"), the `frames` it
  drew and the `seconds` it lasted (`diagnostics.js` `noteEnd`, from `xr-session.js`).

## 0.102.8

### Added
- **Copy details shows what limits text clarity:** each eye's `pxPerDegree` (pixels per degree
  across the view; the panels are drawn at 26) and `layersApi` (whether the browser has WebXR
  layers, which let the headset draw panels itself at its display's full sharpness). VR
  sessions now also ask for the optional `layers` feature (not used yet), so
  `enabledFeatures` says whether the browser grants it. For the Steam Frame's own browser,
  where the text is much blurrier than streamed from a PC (Text sharpness helps but shimmers
  when high).

### Docs
- `hardware.md` and `whats-left.md`: the text clarity investigation, with the Frame's answer:
  each eye 2048×2640 (18.7 px/° across, 24 up and down), `layers` not granted. README What's new
  heading now v0.102.8.

## 0.102.7

### Added
- **Text sharpness** (Settings → Appearance, after Panel size): the panels' text with mipmaps
  (0.102.2) was slightly more readable on the Steam Frame's own browser but blurry. The
  slider (0-100%, default 50%) reads each panel's canvas up to one mipmap level sharper
  (a negative mipmap bias) with an equal edge sharpening (an unsharp mask against a read one
  level blurrier): `panel-pass.js` `uSharp`, from `appearance-options.js` `sharpness()`.
  On a panel drawn about three times smaller than its canvas, edge contrast rose 42% at 50%
  and 72% at 100% (a WebGL render in Chrome). Too high can shimmer. Remembered
  (`textSharpness`); the global reset puts it back to 50%.

### Fixed
- **Enter VR needed two clicks on the Steam Frame** (since 0.102.6): before starting VR,
  StreamXR asked the browser whether passthrough was offered, and that first answer could
  take long enough for the click to stop counting, so the browser refused to start VR. The
  popup's own check now remembers the answer (`diagnostics.js` `arOffered()`), and Enter VR
  uses it without asking again.

### Docs
- README (What's new, now v0.102.7; Make it yours; Want it sharper?), `design-choices.md`,
  `hardware.md`, `whats-left.md` and ARCHITECTURE.

## 0.102.6

### Added
- **Turn passthrough on and off in VR** (Settings → Appearance → Passthrough, a switch with
  Strength under it): wherever the browser offers a see-through session (the Steam Frame's
  own browser), StreamXR now always starts one, falling back to VR if it's refused. With the
  switch off, the frame is cleared opaque and the glass panels blur the video again, just
  like VR; on, the room shows at the Strength set. The switch and the popup's "See your room"
  checkbox are one remembered setting (`passthrough`), so the popup now sets how VR starts.
  Where passthrough isn't offered (desktop Chrome with SteamVR), nothing changes: a VR
  session, no rows. The global reset turns passthrough off.

### Changed
- The Strength slider is dimmed while the switch is off (no more "Needs See your room
  (popup)" note: the switch is always there when passthrough is possible).

### Docs
- README (What's new, now v0.102.6; Make it yours; Why StreamXR), `design-choices.md` (the
  passthrough decision updated: it's no longer chosen only before VR), `hardware.md` and
  ARCHITECTURE.

## 0.102.5

### Changed
- **"Your room" is now Settings → Appearance → Passthrough** (after Panel size): it affects
  every format (around the cinema screen, beside 3D and VR180 videos), not just 2D Cinema.
  It shows only where the browser offers passthrough at all (the Steam Frame's own browser;
  not desktop Chrome with SteamVR), and is greyed out with "Needs See your room (popup)" when
  this session isn't see-through. `appearance-options.js` holds the value (remembered as
  `passthroughAmount`, reset by the global reset); `xr-session.js` tells it whether
  passthrough is offered and on, and clears each frame to black at 1 − its value.

### Docs
- README (What's new, now v0.102.5; Make it yours; Why StreamXR), `design-choices.md`,
  `hardware.md` and ARCHITECTURE name it Passthrough, in Appearance.

## 0.102.4

### Added
- **Your room** (Settings → 2D Cinema, first row): in a passthrough session (the popup's See
  your room, which the Steam Frame's own browser offers: checked 2026-11-06), how much of the
  room shows around the video, 0% (hidden) to 100% (fully, the default), in 5% steps. Each
  frame is cleared to black at 1 − its value (`xr-session.js`), so the headset blends the room
  in at that strength. Greyed out with "Needs See your room (popup)" outside passthrough.
  Remembered (`roomVisibility`); the global reset puts it back to 100%.

### Docs
- README: What's new (now v0.102.4) and Make it yours mention passthrough on the Frame and Your
  room; "Why StreamXR" says it works there. `hardware.md` records passthrough in the Frame's
  own browser; `design-choices.md` has the slider.

## 0.102.3

### Removed
- **Settings → Appearance → Sharpness** (0.102.1): the Steam Frame's own browser caps the
  drawing size too (`nativeScale` 1, as on a PC), so the slider was greyed out on every
  setup it was tried on. The Frame's soft look was the panels' text, fixed in 0.102.2.
  `xr-session.js` makes its drawing surface at the headset's recommended size again.

### Docs
- The README (What's new, now v0.102.3; Make it yours; Want it sharper?), `hardware.md`,
  `whats-left.md` and ARCHITECTURE no longer mention Sharpness; the 0.102.0 summary below no
  longer lists it (it came in 0.102.1).

## 0.102.2

### Fixed
- **The panels' text looked very aliased in the Steam Frame's own browser** (jagged and
  shimmering; the video looked fine): that browser draws fewer pixels per degree than the
  panels' canvases have (`layout.pxPerDegree` 26), so each canvas was shrunk with plain
  linear filtering, skipping pixels. The panels (every one: side panels, toolbars, menus,
  dialogs, the keyboard) and the captions now upload with mipmaps, sampled trilinearly, with
  8x anisotropic filtering for panels seen at an angle (`gl-utils.js` `canvasMipmaps`; WebGL 2,
  as StreamXR prefers; WebGL 1 keeps plain filtering).

### Docs
- **Sharpness doesn't help on the Steam Frame:** its own browser caps the drawing size too
  (`nativeScale` 1, as on a PC), so the slider is greyed out there. The README's What's new
  (now v0.102.2) and Want it sharper? say so; `hardware.md` and `whats-left.md` record it.

## 0.102.1

### Added
- **Runs right on the Steam Frame** (checked 2026-11-06): the Frame's own Chromium browser has
  WebXR from Chromium 157 (SteamOS 0.5.7), and StreamXR works there unchanged, no PC needed.
- **Sharpness is back** (Settings → Appearance, after Panel size): a slider from 100% to 200%
  of the headset's recommended drawing size (WebXR's `framebufferScaleFactor`), capped at what
  the browser allows (`XRWebGLLayer.getNativeFramebufferScaleFactor`). Its hint shows the size
  it draws at (both eyes); where nothing more can be drawn (a PC whose SteamVR already asks for
  the full size, as in 0.101.44) it's greyed out with "Already at this headset's full size".
  Changes right away (a new drawing surface from the next frame), remembered (`renderScale`),
  reset by the global reset. `appearance-options.js` holds it; `xr-session.js` applies it.

### Docs
- **README:** Get started has two paths, **On a PC** and **Right on the Steam Frame (no PC)**:
  updating Chromium, downloading the tar.gz and unpacking it in Konsole (`tar`, or `bsdtar`
  for the zip) into a `StreamXR` folder that updates write over. The PC path says how to unzip
  in File Explorer. What you need, Want it sharper? and the roadmap (native Steam Frame support:
  done) follow; What's new is rewritten for v0.102.1. `hardware.md` and `whats-left.md` record
  the Frame's own browser working.

## 0.102.0

The release of everything since 0.101.16 (0.101.17 to 0.101.75, below): Commenting in VR, the
StreamXR Dashboard, Shorts in Explore, 3D Top & Bottom with the 3D Cinema settings,
and better troubleshooting. No code changes since 0.101.75.

### Docs
- **The README puts installing first**: Get started (with a "You'll need" line, steps for the
  Steam Frame and other headsets, pinning the toolbar button, the Skip Helper as an optional
  extra) right after the intro, then What you need, What's new (rewritten for this release:
  everything since v0.101.16), the features, Controls and Quick troubleshooting (a row for
  "another tab is already in VR"). The background sections follow, and the developer sections
  sit under "For developers" at the end. The roadmap marks the Explore tabs and Commenting as
  done; the known issue about very tall Shorts is gone (fixed in 0.101.46).

## 0.101.75

### Fixed
- **A click on nothing didn't hide the panels while the keyboard was out** (it does with the controls
  panel): the keyboard counted as something to let go of. Now, unless you're typing into a field (the
  first click still stops that), a click on nothing hides everything, the keyboard included, and a
  trigger pull brings it all back with the keyboard still up. The keyboard button while it's hidden
  this way brings everything back too, instead of putting the keyboard away.

## 0.101.74

### Fixed
- **The keyboard lit up only one laser's key**: with both lasers on the keyboard, only one hand's
  key showed its hover ring. Each laser now lights its own key (and the grab bar or a corner
  handle): the panels' hover easing takes a list of controls pointed at (`motion.js` `hovers`),
  which the keyboard gets from both hands.

## 0.101.73

### Fixed
- **Enter VR on YouTube while the Dashboard's Test VR runs gave the generic "VR wouldn't start"**:
  the same as 0.101.72, the other way round. The Dashboard now answers for itself while Test VR
  runs, and the "Watch in VR" popup checks for another tab in VR when it opens (and every 2 s, and
  when Enter VR fails): Enter VR is greyed out and the same note names that tab, with **Exit VR
  there**. The note's code is shared (`vr-elsewhere.js`); the background answers StreamXR's site
  scripts as well as its own pages, never counting the tab that asks.

## 0.101.72

### Fixed
- **Test VR on the Dashboard said something was wrong while a YouTube tab was in VR**: Chrome
  allows one VR session at a time and refuses the second with "NotSupportedError", which Quick
  troubleshooting read as a lost headset. The Dashboard now asks StreamXR's background which tab
  is in VR (`vr-presence.js` answers for each site tab): while one is, Test VR is greyed out and a
  note names that tab, with **Exit VR there**. Quick troubleshooting also reads that error as
  "another tab or app is already in VR" (any page), not a lost headset.

## 0.101.71

### Fixed
- **The controls panel's menus cut into the Settings panel** (Format, Quality, Speed, Volume opened
  while Settings is up): both stood 32 dp in front of the controls panel. The menus now stand at
  48 dp, in front of Settings.

## 0.101.70

### Changed
- **3D depth and Swap eyes have their own Settings tab, "3D Cinema"** (after 2D Cinema, with the 3D
  icon), instead of the end of 2D Cinema. Its note says when the video isn't 3D on the cinema
  screen.
- **The Settings panel is wider** (1280 px, was 1024) so its ten tabs fit with their names at
  full size.

## 0.101.69

### Added
- **3D depth and Swap eyes** (Settings → 2D Cinema, for 3D side by side and 3D top & bottom on the
  cinema screen): the 3D depth slider moves the two eyes' pictures apart (Farther: everything sits
  further back, easier on the eyes when a video's 3D feels harsh) or together (Closer), by up to 5%
  of the picture's width each, with a Default button (as the video was made); Swap eyes is for a
  video whose depth looks inside out. Both are remembered, and the glow and the glass behind the
  panels follow them.

## 0.101.68

### Added
- **3D Top & Bottom on the cinema screen** (requested by
  [u/Timtronic125](https://www.reddit.com/user/Timtronic125) on Reddit): a new format, listed after 3D
  side by side with the same icon, for 3D videos that arrive with both eyes stacked in one frame
  (left eye on top). Each eye sees its half; a tall frame (two full pictures, narrower than 1.2:1) and
  a 16:9 one (each eye squeezed) both show at the picture's own shape. The glow and the glass behind
  the panels read each eye's half too. Picked by hand, as side by side is.

### Changed
- Each eye's part of the frame (`formats.eyeSpans`) is now 2D (`[scaleX, scaleY, offsetX, offsetY]`),
  read by the cinema screen, its glow, the video sphere and the glass (`panel-pass.js`).

## 0.101.67

### Fixed
- **An edited comment kept showing its old text** (in the list it was edited in; another sort showed
  the new one): the comment layout cached each comment's wrapped lines by its id and the sort, so
  the same comment drew its old lines. The cache now also checks the text and lays an edited
  comment out again (`thread.js`).

## 0.101.66

### Fixed
- **Editing still said "Couldn't save"** (the console: "We weren't able to add your reply"): that text
  is a ready-made error inside the Reply dialog YouTube sends with every comment, the edited one too,
  and any `errorMessage` in the answer counted as a refusal. Posting, replying and editing now go by
  the answer's own action result only (a failed status, with YouTube's reason).

## 0.101.65

### Changed
- **An edited comment shows YouTube's "(edited)"**: YouTube answers an edit with the comment's new
  entity alone (no thread around it), which wasn't read; now its saved text and time ("30 seconds ago
  (edited)") show in place.

## 0.101.64

### Fixed
- **Editing a comment said "Couldn't save"** (confirmed by a probe of YouTube's answer in 0.101.65): an answer holding a confirm dialog
  counted as a refusal, and an edited comment comes back with its own "⋮" menu, Delete's confirm
  dialog included. Now only an error message or a failed action status counts.

## 0.101.63

### Added
- **Edit and delete your own comments in VR** (Commenting in VR, step 3): your comments and replies
  have a "⋮" after Reply, opening a small menu with **Edit** and **Delete**. Edit puts the comment's
  text in the field at the bottom, with "Editing your comment" and an x over it; **Save** updates it in
  place (POST `comment/update_comment`). Delete asks first, with YouTube's own question ("Delete
  your comment permanently?"), then takes it from the list, its replies with it (POST
  `comment/perform_comment_action` with its delete token). Both read from the comment's own "⋮" menu
  (`youtube-content.js` `ownMenu`); the Info style gained `rectOf` (for the menu under the "⋮").

## 0.101.62

### Added
- **Click a thread line to fold its replies**: a comment's line folds its replies (as its Hide), a
  reply's line folds that reply's own replies, which then shows "⌄ N replies" to open them again.
  Pointed at, a comment's lines light up in the accent colour, showing what a click folds. A reply
  you post under a folded reply opens it. (`thread.js`: a 28 px strip along each line, ids
  `children:<thread>` / `fold:<at>`; `comments.js` `toggleFold`.)

## 0.101.61

### Added
- **Thread lines in the comments**: a line runs down from each comment's picture and curves into each
  of its replies, so every reply shows which comment it answers, at any depth (as YouTube's desktop
  draws them; past the 3-level indent, a straight line down). In the shared thread layout
  (`thread.js`), so a channel post's comments get them too.

## 0.101.60

### Added
- **Nested replies to any depth**: a reply to a reply to a reply (and deeper) now shows too. The
  reader follows each reply's inline replies all the way down (and keeps a continuation token with
  the reply it belongs to); the Comments panel lists the whole tree in reading order, each level a
  step further in, the indent stopping at 3 levels so deep replies keep the panel's width. A reply
  you post goes right under the comment you answered, at any depth.

## 0.101.59

### Fixed
- **Replies to replies still didn't show**: YouTube sends a reply's own replies inline, in the
  same answer as the reply (its `subThreads`, `replyLevel` 2), not behind a separate "N replies"
  token as 0.101.58 assumed; the reader stopped at each reply's wrapper. It now reads them with
  their reply (a comment's `inlineReplies`), and the Comments panel shows them under it.

## 0.101.58

### Added
- **Replies to replies show in VR**: YouTube now threads a reply to a reply under it, and the
  Comments panel only showed one level. Opening a thread's replies now also reads each reply's own
  replies (its "N replies" token, up to 3 pages each) and shows them one step further in, under
  their reply, as on desktop. A reply you post to a reply shows there too. The thread layout takes
  a comment's `depth` (2).

## 0.101.57

### Added
- **Reply to comments in VR** (Commenting in VR, step 2): signed in, each comment (and reply) has
  a **Reply** button. It turns the field at the bottom into a reply: "Replying to @name" shows
  over it with an x to go back to a new comment, and the field's button says Reply. Replying to a
  reply starts with "@name ", as YouTube does. Enter or Reply posts it (POST
  `comment/create_comment_reply` with the comment's reply token), and it shows first under its
  comment, that thread's replies opened. The Info style's field takes an optional `context` line.

## 0.101.56

### Added
- **Write a comment in VR** (Commenting in VR, step 1): signed in, the Comments panel has an
  "Add a comment..." field along its bottom (live chat's field, with a Comment button). A click
  brings up the VR keyboard; Enter or Comment posts it (no confirm), and your comment shows at the
  top at once, the list scrolled there. YouTube's own placeholder and posting token come with the
  first page of comments (`youtube-content.js` `composeOf`, `postComment`: POST
  `comment/create_comment`); each comment's reply token is read too, for step 2. The Info style's
  `thread` kind takes an optional `input`.

## 0.101.55

### Changed
- **Quick troubleshooting: reinstall SteamVR when it says it's already the OpenXR runtime but
  nothing finds the headset.** Its registration can be broken while its settings say it's set;
  found and tested with [u/Timtronic125](https://www.reddit.com/user/Timtronic125) on Reddit, whose Steam Frame was found again after
  reinstalling SteamVR, which then asked to become the default runtime. In the popup's check 2 (check 7 points to it), a new row in the README's Quick
  troubleshooting table, and Copy details' headset hint.

## 0.101.54

### Changed
- **Quick troubleshooting points to the WebXR samples test** when no headset is found: the most
  likely issue now ends "Quick test: if the WebXR samples (check 7) can't enter VR either, it's
  the PC's VR setup, not StreamXR", and check 7 says what a greyed-out Enter VR there means. The
  README's Quick troubleshooting table gets the same row ("Not sure it's StreamXR?"). From a
  user report where Chrome saw no headset on any site (`docs/known-issues.md`).

## 0.101.53

### Fixed
- **Shorts: a random Short played instead of the next one in Up Next**: when a Short ended,
  YouTube's own autoplay jumped to a related Short of its choosing, and won over the feed's next
  one. A Short of a run now hands over to the next one just before it ends (0.35 s), so YouTube's
  autoplay never starts (its countdown is cancelled if it does); not within 1.5 s of a Short
  opening (the player can still report the last one's time), and not with Loop on.
- **Up Next's Shorts tab showed no "+" on its page count**: the Queue style now takes `more`
  ("1 / 4+", as Explore), set while the Shorts feed can load more.

## 0.101.52

### Added
- **Up Next shows the next Shorts**: while Shorts picked in Explore → Shorts play one after another,
  Up Next has a Shorts tab (it opens when such a run starts and goes when it ends) listing the
  coming Shorts on tall cards, with their titles, channels and views; it reads more of the feed
  as you page. Picking one plays it, and the run carries on from there. The Queue style gained the
  tall layout (`shape: 'tall'`, `perPageFor`).

## 0.101.51

### Added
- **Shorts play one after another**: a Short picked in Explore → Shorts, when it ends, opens the
  next one in the feed if YouTube's Autoplay is on (else it stays paused), reading more of the
  feed as it goes. Opening any other video ends the run. New `shorts-run.js` (YouTube provider).

## 0.101.50

### Fixed
- **Shorts: a few cards had no view count** (each page's first one): it came with its title and
  channel but not always its views, and only untitled cards were looked up. Any card missing its
  title, channel or views is now looked up.

## 0.101.49

### Fixed
- **Shorts: two cards filled the Explore panel**: the tall layout took one row as tall as all the
  standard rows. It now uses as many rows as keep the cards at least 150 px wide (Explore: 4 x 2,
  8 a page).
- **Shorts: most cards had no title or channel**: YouTube's Shorts feed names only the first Short
  of each page. The Shorts on screen now have their title, channel and views looked up (once each,
  YouTube's `player` request) and appear as they arrive.

## 0.101.48

### Added
- **Explore → Shorts**: YouTube's endless Shorts feed (what the left menu's Shorts button opens),
  on tall 9:16 cards, four to a page, more loading as you page through. Clicking one plays it on
  the cinema screen. A new tall card layout in the Catalog style (`shape: 'tall'`, grid.js) and a
  feed reader (`youtube-home.js` `shorts()`: the reel sequence API). Next: the next Short when one
  ends (following Autoplay), then the next Shorts in Up Next.

## 0.101.47

### Fixed
- **The cinema screen's move bar ran into the corner handles on a narrow screen** (a Short):
  it was always 0.9 m wide. It now shrinks with the screen, leaving room for the corners (a Short
  at the default size: about 0.4 m), never under 0.2 m; its grab zone shrinks with it.

## 0.101.46

### Fixed
- **A Short on the cinema screen came out very tall, and resizing it made the next regular
  video small**: the screen kept one width for every video, its height following the video's
  shape. It now keeps a 16:9 frame and fits each video inside it, as a TV does: 16:9 and wider
  fill its width (as before), taller ones fill its height (a Short at the default size: 1.0 x
  1.8 m instead of 3.2 x 5.7 m). The remembered size is the frame's, so one size suits both.

## 0.101.45

### Changed
- **The Movies & TV tabs (Explore, You) explain instead of promising**: "Coming Soon" is now
  "YouTube's movies and shows are copy-protected, so they can't play in VR yet. Watch them on
  the desktop." under the Movie icon. Every film on YouTube, free ones too, is DRM-protected,
  so this tab won't be built. A placeholder too long for one line now wraps, centered, with its
  icon above (short ones like "Coming Soon" look as before).

## 0.101.44

### Removed
- **Settings → Appearance → Sharpness** (0.101.42): Chrome caps the drawing size at the
  headset's recommended size (Copy details: `framebuffer` 5288×2644 at both Standard and
  Sharpest, `nativeScale` 1 on the Steam Frame), so it changed nothing. Copy details still
  records the drawing size each time it changes.

### Docs
- README, Quick troubleshooting: **Want it sharper?** Raise SteamVR's own Render Resolution
  (Settings → Video), which decides the size StreamXR draws at.

## 0.101.43

### Changed
- **Copy details records the drawing size again after each Sharpness change** (the
  headset's `framebuffer`, now with the `sharpness` asked for, beside Chrome's maximum
  `nativeScale`): it was recorded once per VR session. To see whether Sharper and Sharpest
  really draw more pixels on a given PC (they looked the same on the maintainer's).

## 0.101.42

### Added
- **Sharpness** (Settings → Appearance): Standard, Sharper or Sharpest draws the headset's
  picture with more pixels (WebXR's `framebufferScaleFactor`: 1, 1.25, 1.5) for sharper
  video and text, at more work for the graphics card. Remembered; changes right away.

### Changed
- **Recentering fades instead of jumping** (the Recenter button and Grip): the view dims to
  black for a moment, recenters, and comes back (0.12 s out, 0.18 s in), as Android XR's
  motion guide asks for whole-world moves (`src/streamxr/page/fade-pass.js`). The recenter as
  VR starts stays instant.
- **Menus and dialogs have easier small targets**, like every panel already did: a control
  drawn smaller than 72 px (Android XR's 56 dp) can be hit anywhere within that size.
- **One shared Settings panel** (`src/streamxr/page/settings-panel.js`): the shell's tabs
  (2D Cinema to Language) are built once; YouTube adds Playback and Audio before them, the
  Dashboard adds none. The same panel as before (compared tab by tab from the same data).

## 0.101.41

### Fixed
- **The controllers and lasers froze in the air while the SteamVR dashboard was open**: the
  browser gets no controller updates then (the session is "visible-blurred"). They're now
  hidden while it's open and come back when it closes; the video keeps playing as before.

## 0.101.40

### Fixed
- **The Home feed's chip row slid back to its start after picking a chip** (signed in): after
  a pick YouTube may offer a slightly different set of chips, and a row whose contents change
  slides back. The chips already shown now stay, in place, with new ones after them (as
  Gaming's pills since 0.96.6). A sliding row (tabs, chips) also keeps its place through a
  moment with nothing in it.

## 0.101.39

### Fixed
- **The Home feed's chips re-shuffled once a chip's videos loaded** (signed in): picking a
  chip loads the feed again, and YouTube sends its personalised chips in a different order
  each time. The order first shown now stays while the page is open (new chips go at the end).

### Notes
- Checked in the headset (2026-10-28): the left controller does everything the right one does;
  switching tabs or minimizing Chrome leaves VR running as it was; the Captions button is
  greyed out on a video without captions.

## 0.101.38

### Fixed
- **"Material Color Utilities missing: keeping the default palette"** on the StreamXR
  Dashboard's Test VR (in `chrome://extensions` → Errors): the Dashboard didn't load Google's
  Material Color Utilities (`third_party/`), which the panels' Material 3 palette is made with,
  so its VR panels fell back to the default colors. It now loads them first, as a site's page
  does (the only script of that list it was missing).

## 0.101.37

### Removed
- The toolbar popup's temporary "WebXR check (developer test)" link (0.101.27). The page
  itself stays for developers: `chrome-extension://<id>/tools/xr-check/xr-check.html`.

### Docs
- **The README covers the StreamXR Dashboard**: Get started (the welcome when you install,
  checking your setup with Test VR, choosing "Allow while visiting the site" when Chrome asks
  to use VR devices), a "The StreamXR Dashboard" section, Quick troubleshooting from the
  toolbar button, and Your privacy (the Dashboard and popup run on your PC, the background
  script only opens the Dashboard once and the sites you pick, no new permissions).
- `docs/whats-left.md`: the StreamXR Dashboard is done (Road to 1.0, item 11), its cross-page
  VR hidden; `docs/Home-Page.md`: step 6 done.

## 0.101.36

### Changed
- **Cross-page VR is hidden for now**: the Dashboard's "Enter VR when a site opens" switch
  (sites just open), the toolbar popup's "Enter Dashboard in VR" and the Sites panel in the
  Dashboard's VR. They work, but without the Skip Helper they need a key press or click on the
  new page, too clumsy for users. One switch brings them back (`CROSS_PAGE_VR` in
  `src/streamxr/home/home-ui.js`) once VR can carry over without the Skip Helper. Test VR and
  everything else on the Dashboard stay.

## 0.101.35

### Changed
- **StreamXR Home is now the StreamXR Dashboard** everywhere you see it: the page's title, its
  name in VR (the controls panel, the Your setup panel), the toolbar popup, the layer on a site
  opened from it ("Opened from the StreamXR Dashboard"), the README. The code and the docs
  still call it Home.

## 0.101.34

### Added
- **A Sites panel in Test VR on StreamXR Home** (the right side): each site with "Opens in VR";
  picking one leaves Home's VR and opens the site, entering VR there (by itself with the
  Skip Helper, on a key press or click without it). "More sites coming" in its corner.
- **Enter Dashboard in VR** in the toolbar popup: opens StreamXR Home with a full-page
  "Press any key or click anywhere to enter VR" (after "Getting VR ready…"); that input starts
  VR on Home. Esc cancels.

### Changed
- The toolbar popup's **Open StreamXR Home** is now **Open StreamXR Dashboard**.
- `home-ui.js` has `openSite(site, vr)`, shared by Home's rows, the popup and the Sites panel.

## 0.101.33

### Fixed
- **The countdown showed without the Skip Helper** (a site opened from StreamXR Home): the
  site always offers its helper's click, installed or not, so it counted down for a click
  that couldn't come before asking for a key. It now asks the Skip Helper first
  (`ns.siteHelper.available()`) and goes straight to "Press any key or click" without it.

## 0.101.32

### Changed
- **"Starting VR in 3…2…1" before the Skip Helper clicks** (a site opened from StreamXR Home):
  Esc there cancels cleanly (VR never starts); any other key or a click starts VR at once.

### Fixed
- **Esc right as VR started didn't leave VR** (0.101.31): when VR started first, the layer was
  already gone and Esc did nothing. For 3 s after VR starts, Esc now leaves it again.

## 0.101.31

### Fixed
- **No logo, or YouTube's plain logo instead of Premium, on the screen when VR started by
  itself** (a site opened from StreamXR Home with the Skip Helper): VR started before the page
  had drawn its logo, or while it still showed the plain one. The screen now looks at the
  site's logo again 1.5, 4 and 8 s after VR starts and shows it if it changed.
- **Esc on "Starting VR…" still entered VR**: the Skip Helper's click had already gone out. Esc
  now also leaves VR again as soon as it starts.

## 0.101.30

### Fixed
- **Opening a site from StreamXR Home didn't enter VR** (0.101.29): the background only
  accepted the request from StreamXR pages outside a tab (the toolbar popup), so Home's (in a
  tab) was turned away and a plain tab opened. It now accepts any page of StreamXR's own.
- **Home's Test VR session kept running** in Home's tab when a site was opened from Home,
  which stops the site from entering VR (one VR session at a time): it now ends first.

## 0.101.29

### Added
- **Enter VR when a site opens** (StreamXR Home, step 5; `docs/Home-Page.md`): a switch in
  Home's Sites (on by default). Opening a site from Home or the toolbar popup then goes
  straight into VR there: by itself with the Skip Helper installed (its real click), or, without
  it, a full-page **"Press any key or click anywhere to enter VR"** (any key press, e.g. the
  space bar, or a click starts VR; Esc cancels). "Getting VR ready…" shows while the headset is
  found. Home and the popup say which you'll get.
- StreamXR's background now opens sites for Home and the popup and remembers, for that tab
  only and for a minute, that VR is meant; a site's page asks it on load
  (`src/streamxr/ui/auto-enter.js`, the shell's; the site gives its helper as
  `ns.siteHelper`). Only StreamXR's own pages can ask, so no link or web page can start VR.
  No new permission.

### Removed
- Test 2's address mark (`#streamxr-autovr`): any web page could link to it. Test 2 on the
  developer check page now opens YouTube the way Home does.

## 0.101.28

### Fixed
- For developers, Test 3 in `tools/xr-check/`: Start Test 3 kept keyboard focus, so a Space
  pressed it again instead of reaching the test; and presses while VR was still running
  re-armed the test (each then failing with "already an active XRSession"). Start now gives up
  focus and does nothing once running, and only a press with no session running counts.

### Notes
- **Test 3 works** (0.101.26): the keyboard's space bar (or a click) starts VR again with no
  Skip Helper, as long as the page has keyboard focus (lost after the SteamVR dashboard or
  taking the headset off; a click brings it back). StreamXR Home's step 5 uses it for people
  without the Skip Helper: a "Press any key or click anywhere to enter VR" layer
  (`docs/Home-Page.md`, `docs/hardware.md`).

## 0.101.27

### Added
- **TEMPORARY: a "WebXR check (developer test)" link** at the bottom of the toolbar popup,
  opening `tools/xr-check/` in a new tab (there was no way to reach it). To remove before the
  release (`docs/Home-Page.md`, step 6).

## 0.101.26

### Added
- For developers: **Test 3 in `tools/xr-check/`**: can a real key press (e.g. a Steam Frame
  controller button mapped to a keyboard key in Steam Input) start VR again from inside the
  headset, with no Skip Helper? After each session ends, the page waits for any key press or
  click and enters VR right inside it; it logs what arrived, keys pressed while in VR, and the
  page's focus. Chrome has no WebXR in-VR navigation (`sessiongranted`: `false` in the
  maintainer's Chrome 156), so this is the Skip-Helper-free route to check first.

### Notes
- StreamXR Home's step 4 (Test VR, with Settings and the grab bar fix) works in the headset.

## 0.101.25

### Added
- **Settings in Test VR on StreamXR Home**: the controls panel's Settings pill (it was
  missing: Settings is a site's panel), with the shell's own tabs: 2D Cinema, Appearance,
  Safe zone, Auto-hide, Laser, Keyboard and Language (a site's Settings adds its own, e.g.
  YouTube's Playback and Audio).

### Fixed
- **The grab bar's handle stuck out of a short toolbar's grab bar** (a side with one panel,
  as on Home): the handle is now shorter on a short grab bar, inside it with room at each end.

## 0.101.24

### Added
- **Test VR on StreamXR Home** (step 4; `docs/Home-Page.md`): a red **Test VR** button under
  the headset's status (usable once a headset is found; Exit VR while in VR) enters VR right
  on Home with the real StreamXR shell: StreamXR's logo on the screen, the controls panel
  saying your setup works, and a **Your setup** side panel with what to try and what to do
  next. A failure says why, opens Quick troubleshooting and goes into Copy details. Home's
  VR settings are its own (an extension page keeps its own storage).
- For other sites and BrowseXR: the shell now also runs on a page that isn't a site, with
  Home's own provider (`src/streamxr/home/home-provider.js`); nothing in the shell changed.

## 0.101.23

### Added
- **StreamXR Home** (step 3; `docs/Home-Page.md`): a page of StreamXR's own, on the desktop:
  the headset's status and Quick troubleshooting (with Copy details), the sites (Open
  YouTube), and the version. Material 3 Expressive like the popup, a fixed-width card.
- **A first-run welcome**: Home opens once when StreamXR is installed (not on updates or
  reloads), with three steps (start SteamVR, wait for Headset ready, open a site and press
  its VR button, choosing Allow when Chrome asks); "Got it" puts it away. A small background
  script does it; no permission.
- **Open StreamXR Home** in the toolbar popup.

### Changed
- The toolbar popup and Home share their pieces (`src/streamxr/home/home-ui.js` and
  `home-ui.css`): the status line, the sites' rows, Quick troubleshooting.

## 0.101.22

### Changed
- **The toolbar popup says "Looking for a headset…" first**: a newly opened page doesn't
  see the headset for a few seconds (Chrome answers "none", then reports its VR devices
  changed), so it said "No headset found" with Quick troubleshooting open before turning
  green. Now "no headset" only counts once Chrome has reported in, or after 8 s; meanwhile
  the status is neutral, troubleshooting stays folded, and it checks every 0.5 s.
- **Sites show their own icon** in the toolbar popup (YouTube's, on a light tile), loaded
  from the site itself, not copied into StreamXR; the plain mark on the site's color shows
  if it can't load. A site's entry names its icon (`icon`).

## 0.101.21

### Added
- **A popup on StreamXR's toolbar button** (StreamXR Home, step 2; `docs/Home-Page.md`): the
  headset's status ("Headset ready", or what's wrong), **Open YouTube** (a new tab), a plain
  "More sites coming", and **Quick troubleshooting** folded, opened by itself when something's
  wrong, with its Copy details. It checks the headset itself, again every 2 s while open.
  No new permission (`manifest.json` `action` popup; `chrome.tabs.create`). Its Open StreamXR
  Home button comes with Home (step 3).
- For other sites: `ns.homeSites` (`src/streamxr/home/sites.js`), where each site adds its
  entry (name, address, color) from `src/sites/<site>/home/site.js`, so Home and the popup
  never name a site.

## 0.101.20

### Changed
- **StreamXR Home, step 1** (the plan: `docs/Home-Page.md`): Quick troubleshooting and Copy
  details moved from the popup's code into a shared file, `src/streamxr/ui/troubleshoot.js`,
  for the toolbar popup and StreamXR Home to use too. Nothing visible changes (the popup's
  HTML compared identical before and after from the same mock data).

### Docs
- **StreamXR Home is a 1.0 item**: the agreed plan in `docs/Home-Page.md`, the decisions in
  `docs/design-choices.md`, and Road to 1.0's new item 11 in `docs/whats-left.md`.

## 0.101.19

### Fixed
- **Copy details' `gpus` on Windows**: Chrome there ignores WebGPU's "high-performance" /
  "low-power" choice (it warned in the console every check and always reported one card),
  so the two-card check couldn't work and Quick troubleshooting hid its graphics card hint.
  It's no longer asked on Windows (`gpus` says why); the hint goes back to guessing a
  built-in card from its name.

### Notes
- Test 2 (0.101.18) works: VR started by itself on a YouTube tab opened from the check
  page, 0.6 s after the headset was found, through the Skip Helper's real click
  (`docs/hardware.md`).

## 0.101.18 (Skip Helper 1.4.0)

### Added
- For developers: **Test 2 in `tools/xr-check/`**: can VR start on a page opened from
  elsewhere with no click of yours? "Open YouTube and start VR" opens YouTube's home page
  marked `#streamxr-autovr`; StreamXR then puts a see-through Enter VR target on the page
  and asks the Skip Helper to click it for real (VR only starts from real input). Results in
  the console's "[streamxr] auto Enter VR" lines and Details' `lastStart`. Nothing happens
  without the mark.
- **Skip Helper 1.4.0** can press one more thing, still only in YouTube tabs and only when
  StreamXR asks: StreamXR's own Enter VR target (`#streamxr-autoenter`), found by itself,
  no coordinates taken.

## 0.101.17

### Added
- For developers: **`tools/xr-check/`**, a test page the extension owns
  (`chrome-extension://<id>/tools/xr-check/xr-check.html`) that checks whether WebXR works on
  an extension page: what the page can see, then Enter VR into a plain changing color, and
  how the session started and ended (a one-line outcome, and Copy results). The first check
  toward a StreamXR Home page; nothing users see changes. Styled like the popup (Material 3
  Expressive: its color roles, dark or light with the system, a 28 px card, pill buttons with
  hover and press states) and following Android's desktop design principles (a fixed-width
  card, buttons at their own width, a visible focus ring, Enter VR focused first).

## 0.101.16

The release after v0.101.7: everything from 0.101.8 to here (help for a headset that isn't
found or VR that won't start). The README's "What's new" describes it.

### Added
- **Copy details in Quick troubleshooting**: its last check reads "Still stuck? [Copy details]
  and open an issue on GitHub", so a report needs no trip into Details (which stays as its own
  section, with Save video frame and the live readout).

## 0.101.15

### Changed
- **Quick troubleshooting's checklist**: check 5 is for any PC with two graphics cards (most
  gaming laptops, and desktops with built-in graphics too), not only laptops; check 6 adds
  turning off other VR or WebXR extensions (like the WebXR API Emulator).

## 0.101.14

### Added
- **More in Copy details:**
  - `gpus`: the computer's high-performance and low-power graphics cards as WebGPU sees them,
    and `twoGpus` when they're different cards (filled in a moment after the first check).
  - `xrNative`: whether the page's WebXR is the browser's own, or another extension's
    stand-in (e.g. the WebXR API Emulator).
  - `timeline`: the first headset check (how long after the page loaded, and whether a
    headset was there), and when one was first found and last lost.
  - `warnings`: StreamXR's last 10 warnings and errors (its `[streamxr]` console lines and
    uncaught errors from its own files), with video, playlist and channel ids and every
    URL's query replaced by "…".
- **Quick troubleshooting uses them**: "Another extension is standing in for the browser's
  VR" when WebXR isn't the browser's own; the graphics card line says for sure when the
  browser draws with the low-power card of two (and stays quiet on a one-card PC); a headset
  found earlier and gone now counts as "went away".

## 0.101.13

### Fixed
- **The popup's scrollbar ends sat on its rounded corners**: the popup itself no longer
  scrolls; its contents scroll inside it, with room above and below, so Chrome's own thin
  scrollbar (arrows and all) stays clear of the corners.

## 0.101.12

### Changed
- **The popup's scrollbar is Chrome's own thin one again** (as before 0.101.9): the custom
  scrollbar of 0.101.9 to 0.101.11 looked worse on YouTube.

## 0.101.11

### Changed
- **Quick troubleshooting's "can't see SteamVR"** now says that other VR software (Quest
  Link, Virtual Desktop) can take over the OpenXR runtime, without reading the checklist.

### Fixed
- **The popup's scrollbar arrows still sat on its rounded corners** on YouTube: YouTube's own
  scrollbar color is inherited, which makes Chrome ignore the popup's scrollbar style; the
  popup now resets it.

## 0.101.10

### Changed
- **Quick troubleshooting** has a new check: other VR software (Quest Link, Virtual Desktop…)
  can take over OpenXR even while closed, and how to set SteamVR back. The **WebXR samples**
  and **open an issue on GitHub** are now links (opening in a new tab).
- **The popup is a little wider** (344 px, was 312).

### Fixed
- **The popup's scrollbar arrows stuck out past its rounded corners**: the arrows are gone
  and the bar sits further in from the edge.

## 0.101.9

### Added
- **Quick troubleshooting in the popup** (between Controls and Details, opened by itself when
  something's wrong): a **Most likely issue** worked out from the Details (the browser can't
  see SteamVR; the headset came and went; SteamVR wouldn't start VR; the browser blocked it;
  plus a line when the browser draws with a built-in graphics card), then a short checklist:
  SteamVR before the browser, SteamVR as the OpenXR runtime, quitting the browser fully, two
  graphics cards, one VR app at a time, the WebXR samples, and opening an issue. It updates
  every second while open.

### Changed
- **"No VR headset found" is shorter** and points to Quick troubleshooting for the rest.

### Fixed
- **The popup's scrollbar stuck out past its rounded corners**: it's now a thin rounded bar
  inside them.

## 0.101.8

### Added
- **More in the popup's Details** (Copy details), to find out why a browser sees no headset:
  `browser` (its brands and full versions, e.g. Chrome / Edge / Vivaldi, and the OS),
  `gpu` (the graphics card WebGL draws with), `lastStart` (how the last Enter VR went: the
  error's kind, message, where it failed and when), `deviceChanges` (the browser's "VR
  devices changed" events) and `vrActive`. With no headset found, `headset` says what to try
  instead of "enter VR first".
- **"Couldn't start VR" names the error's kind** (e.g. `InvalidStateError: …`).
- **The "No VR headset found" message** and the README's Quick troubleshooting now cover
  setting SteamVR as the OpenXR runtime, quitting a browser that keeps running in the
  background, and what to do about "Couldn't start VR: InvalidStateError".

## 0.101.7

The release after v0.93.3: everything from 0.93.4 to here. The README's "What's new" describes
it (now with the queue's Clear and Save).

### Fixed
- **Adding to the queue sometimes moved Up Next's "playing" mark to the next video** (and the
  Queue tab's count with it): the player's position in the list can be one ahead for a moment;
  the playing video is now found by the video the tab is on.

## 0.101.6

### Fixed
- **Clearing the queue left it in Up Next until another video started** (YouTube's own page
  cleared it): the watch page keeps the cleared queue in its data until the next video, and
  that copy is now ignored too.

## 0.101.5

### Changed
- **The queue's Save menu drops down under its button** (as Material menus do) instead of
  opening in the middle of the view: centred on Save, inside the Up Next panel's width and
  clear of the side toolbar over the panel's edge. The shell: `host.openMenu(control,
  { below: true })` replaces `{ centred: true }`.

## 0.101.4

### Changed
- **The queue's Save and Clear buttons fill in YouTube's red** while their menu or dialogs are
  up, so you can see which one you're in.
- **The queue's Save menu opens in the middle of the view** (where a dialog goes), not up at
  its button. The shell: `host.openMenu(control, { centred: true })`.

### Fixed
- **The pointing ring round a scrolling menu's first and last rows was cut off.**

## 0.101.3

### Fixed
- **The queue's Save menu said "Couldn't save (… HTTP 400)"** instead of listing your
  playlists: YouTube refuses that list asked for several videos at once; it's now asked for
  the queue itself (its list id).

## 0.101.2

### Fixed
- **Clearing the queue left an empty Queue tab** (its rows blank) until another video played:
  YouTube's page and player keep the cleared queue a while, so a queue cleared from VR is now
  forgotten at once, and its tab goes.
- **After making a new playlist, the Save menu stayed open**: a short dialog now says it's
  made (OK closes it).

## 0.101.1

### Added
- **Clear the queue**: a **Clear** button on Up Next's Queue tab; a dialog asks first, then
  YouTube's own Clear runs (as its Queue box's button does).
- **Save the queue**: a **Save** button on the Queue tab opens a menu: **New playlist…** (name
  it on the VR keyboard; a private playlist of the queued videos), then Watch later and your
  playlists (ticked when one already holds the whole queue; a choice adds every queued video).
- The shell: `host.prompt()`, a dialog with a text field typed into on the VR keyboard (Enter
  creates, Escape cancels); the Queue style's `rectOf` (menus opening from its page's buttons);
  the `clear_all` icon.

## 0.101.0

Release prep after v0.93.3 (everything from 0.93.4 to 0.100.1 below), with no code changes of
its own; the queue's Clear and Save followed, and the release is 0.101.7.

### Changed
- The README's "What's new" now describes this release; its feature list, roadmap and known
  issues are brought up to date.

## 0.100.1

### Fixed
- **Adding to the queue jumped Up Next to the Queue tab**: the tab now just appears (a newly
  started playlist still opens on its tab).
- **The pointing ring round a playlist's (or the queue's) rows was cut off at the sides**: the
  rows are a little narrower, so the ring fits inside the page.

## 0.100.0

### Added
- **Add to queue**: pointing at a video card (in Explore, You, Search, the Channel panel and
  Up Next) shows a round **Add to queue** button on its thumbnail's bottom-left corner;
  clicking it adds the video to YouTube's own queue (a check shows it's queued), clicking the
  rest of the card still plays it. Shorts, playlists and live streams have none.
- **The queue in Up Next**: YouTube's queue gets its own **Queue · 1 / 4** tab, the same page
  as a playlist (the playing video marked, a row plays it). As on YouTube, the queued videos
  play after the current one.
- The shell: a card can have a `quick` button (`styles/kit.js`); the `add_to_queue` icon.

## 0.99.2

### Added
- **Follow your head follows up and down too**: looking more than 25° up or down for the
  delay turns the screen and the panels up or down with you (a recenter levels them again).
- **Follow delay and Follow speed sliders** (Settings → 2D Cinema, each with Default): the
  defaults are now a shorter delay (0.6 s, was 1 s) and a gentler speed.
- **Settings tabs scroll**: a tab with more rows than fit (2D Cinema now has nine) scrolls,
  with the stick or by dragging, with a bar on the right; each tab keeps its place.

### Fixed
- **Follow your head crept after you while you read a side panel without pointing at it**:
  looking at a panel now counts as using it, so nothing follows.

## 0.99.1

### Fixed
- **The Follow your head switch never showed as on**: the setting was saved, but the switch
  wasn't told, so it always drew as off (and each click saved "on" again).

## 0.99.0

### Added
- **Follow your head** (Settings → 2D Cinema; off by default; requested by [u/boatOV](https://www.reddit.com/user/boatOV) on
  Reddit): on a 2D video, once you've turned more than 35° away from the screen for a second,
  the screen and the panels glide round to where you're facing, so you never need to
  recenter. A lazy follow: glances don't move anything, and nothing moves while you're
  pointing at a panel, holding or dragging something. 180°/360° and 3D videos stay put.

## 0.98.2

### Added
- **The autoplay countdown in VR**: while YouTube counts down to the next video at a video's
  end, the next video floats above the Autoplay button ("Up next in 5", its thumbnail, title
  and channel), and hidden panels come back for it. Clicking it plays that video now;
  switching Autoplay off cancels the countdown. Read from YouTube's own player (UNVERIFIED).

## 0.98.1

### Fixed
- **The end screen didn't show with the panels hidden**: like a skippable ad, it now brings
  hidden panels back (the shell's panels get `host.reveal()`).
- **The previous video's end screen stayed on the next one**: just after a switch, the end
  screen read a moment earlier (and the player's time) could still be the previous video's,
  so the tab came straight back with the old tiles. The tiles now say which video they're
  for, and a new video's end screen can only start once it has played for a moment.

## 0.98.0

### Added
- **The end screen in Up Next**: when a video's end screen starts (its last seconds), Up Next
  gets an **End screen** tab with the creator's suggested videos and playlists, and other
  channels, as cards; it switches to the tab, and opens if it was closed. The tab stays until
  another video starts. A video plays, a playlist opens its page, a channel opens in the
  Channel panel. The video's own channel and Subscribe tiles are left out (the controls panel
  has both), as are links to other sites.

## 0.97.4

### Fixed
- **An info card's video showed first in Up Next**: reading Up next from the page also picked
  up the description panel's info cards (YouTube keeps that panel in the same side column);
  links inside YouTube's side panels are now skipped.
- **The info card teaser could come up with the panels hidden**: like Skip ad, a teaser now
  brings the controls panel back, and it stays while the teaser shows.

## 0.97.3

### Changed
- **The Cards menu shows the cards as videos**: each row has the video's thumbnail with its
  length, its title, and channel · views · age (the shell's menus can now show a picture on
  a row's left).
- **The info card teaser is clickable**: pointing at it and clicking plays the card's video.

## 0.97.2

### Fixed
- **Info cards read from where YouTube keeps them**: the video's description data (its
  "infocards" section), so the Cards menu lists the real cards (title, then channel, views
  and age), and the button is greyed only on videos without any.
- **The teaser now follows YouTube's own**: the cards' times aren't in YouTube's data, so the
  teaser floats above the Cards button while YouTube's player shows its card teaser (read
  from the player, UNVERIFIED), with the card it's about. The "View corrections" teaser every
  video has is ignored.

## 0.97.1

### Fixed
- **Every video seemed to have a "View corrections" info card** (the Cards button never
  greyed out): YouTube's card list holds that teaser on every video, with nothing behind it
  but its corrections panel. It's left out; the real cards are still to read (they weren't in
  that list on a video that has them).

## 0.97.0

### Added
- **Info cards**: a **Cards** button on the controls panel (after Captions; greyed on a
  video without cards). Its menu lists the video's cards (title, what it is, when it comes);
  a choice plays the card's video or playlist (a link to another site says it opens on
  desktop). When a card's time comes, its teaser floats above the button for 6 seconds,
  like the Previous / Next hover card, and the button's icon fills.
- **Autoplay** on the controls panel (next to Play, on the right): YouTube's own switch,
  On / Off under its icon.
- The shell: a site button can have a `teaser` (a card floating above it); the `autoplay`
  icon.

### Changed
- **The controls panel is wider** (1408 px, was 1216) so its 13 buttons keep their full size
  and the row stays even on both sides of Play.

## 0.96.6

### Fixed
- **The pill row jumped back to its start after picking a pill** (seen on Gaming's game
  shelves): a chosen section reads fewer pages, so it offered fewer pills; the pills already
  offered now stay, with new ones added after them. A sliding row also keeps its place when
  more pills arrive at its end.

## 0.96.5

### Added
- **Gaming's game shelves** (signed in): each game's row of videos on YouTube's Gaming page
  (Fortnite, Red Dead Redemption 2, Half-Life: Alyx ...) is now a pill on Explore's Gaming
  tab, with its videos; a pill's "View all" leads to the game's own page. The game cards
  themselves ("Top live games", Playables) are left out: they're games, not videos.

## 0.96.4

### Added
- **A shuffle card on Next while shuffle is on**: pointing at the controls' Next shows "A
  random video from this playlist · Shuffle is on" with the shuffle icon, instead of no card
  (the next video isn't known until it plays). With shuffle off, the next video's card as
  before. The generic card takes an `icon` drawn in place of a missing picture.

## 0.96.3

### Changed
- **No Next preview while a playlist is shuffled**: YouTube only picks the next video when it
  gets there (its own Next preview shows the in-order one too), so the controls' Next shows
  no card instead of a wrong one. Reverts 0.96.2's attempt to read it from the player's Next
  button (it showed the in-order video).

## 0.96.2

### Fixed
- **Next showed the in-order video with shuffle on**: the controls' Next (its hover card)
  now shows the video YouTube will actually play next, read from the player's own Next
  button while the playlist's shuffle is on (UNVERIFIED that its link follows the shuffle).
- **Save showed different states in two panels**: saving or removing a playlist now shows at
  once on every open page of it (Up Next's playlist tab and a page opened from a card).

## 0.96.1

### Changed
- **Up Next's playlist tab is now the playlist as a page** (as when a playlist is opened from
  its card): its picture, title and position, **Shuffle** (an on / off toggle) and **Save**,
  then all its videos as rows, the playing one marked and brought into view when it changes.
- **A playlist card in Up Next's Recommended opens its page** in Recommended's place (a back
  button returns), instead of playing at once. Mixes still play at once.
- The Queue style can show a collection page, scrolling.

### Fixed
- **Shuffle only shuffled the first video**: after YouTube's Shuffle play, StreamXR now also
  turns on the watch page's own playlist shuffle once it shows (UNVERIFIED: the toggle is
  found by its "Shuffle" label).

## 0.96.0

### Added
- **A playlist's page before playing it**: clicking a playlist card in Explore, You, Search
  or the Channel panel opens the playlist in that panel: its picture, title, author, stats
  and description, **Play all**, **Shuffle** and **Save** (to your library, signed in), then
  its videos as rows, more loading as you scroll. A row plays the playlist from that video.
  **Back** (or the tab again) returns to the list; the playlist stays open while you use
  other panels. Mixes still play at once.
- The shell's **collection page** (`styles/collection.js`), shown by the Catalog and Profile
  styles under a back button; the Catalog style can now scroll it. The `shuffle` and
  `playlist_add_check` icons.

## 0.95.9

### Added
- **"Members only" on members-only posts**: the same Members only flag as on members-only
  video cards, after the channel's name (in the Membership tab's Posts, the Posts tab and an
  opened post). The Profile style's posts take `flags` for this.

## 0.95.8

### Added
- **Your membership in the Channel panel**: on a channel you're a member of, the Membership
  tab has three pills: **Perks** (your level, how long you've been a member, and your perks
  with their custom emoji and loyalty badges), **Videos** (YouTube's highlighted
  members-only videos) and **Posts** (recent members-only posts, with likes, polls and
  comments as on the Posts tab).

## 0.95.7

### Added
- **The Channel panel's Podcasts tab**: the channel's podcasts, their square covers shown
  whole in the cards.

### Fixed
- **The Channel panel said "Subscribe" on a channel you're subscribed to** (seen on one
  you're a member of): YouTube's answer for the channel now wins over the first guess from
  the watch page, which could be the previous video's. A subscription change also drops the
  channel's saved answer, so reopening it shows the change.
- **No Membership tab on a channel you're a member of**: members get YouTube's Membership tab
  but no Join button, so the tab now shows whenever the channel has one. Without a Join offer
  it says your membership is on desktop for now.

## 0.95.6

### Removed
- The members-only dialog's console diagnostics (0.95.4): the cause is fixed (0.95.5, works
  in the headset).

## 0.95.5

### Fixed
- **The members-only dialog on a normal video opened right after a members-only one** (found
  with 0.95.4's log): the checks behind it were cached for half a second, so just after the
  switch the new video got the previous video's answers ("won't play", "members only"). Those
  checks now start over the moment the playing video changes.

## 0.95.4

### Changed
- **Diagnostics for the members-only dialog** (it still comes up on a normal video opened
  right after a members-only one): each time it comes up, the console logs what it was decided
  from ("[streamxr] members-only dialog for …": the address, the playing video, the player's
  and the watch page's data), to find the cause.

## 0.95.3

### Fixed
- **The members-only dialog on a normal video, again:** a video now counts as members only
  only when the watch page itself marks it so (the "Members only" badge under its title),
  read from the page's data for the playing video, so the player's leftover status from the
  previous video can't set it off. The dialog also asks again only after a normal video has
  played for a moment.

## 0.95.2

### Fixed
- **The members-only dialog still came up on a normal video opened right after one:** the
  player's leftover data for the members-only video doesn't name its video, so the check in
  0.95.1 couldn't tell it was stale. The data last seen with the previous video is now ignored
  until the player has the new video's.

## 0.95.1

### Fixed
- **The members-only dialog** showed only OK on a members-only video (it asked before the page
  had the offer: it now waits up to 3 s for it), and came up again on the next, normal video
  (the player still held the previous video's status for a moment: only the playing video's
  counts now). It also comes back each time you open a members-only video again.

## 0.95.0

### Added
- **Members-only videos offer their channel's membership:** opening one brings up a dialog
  ("Members only: <channel>", YouTube's line about the level it needs) with **See perks** and
  OK. See perks opens the channel's new **Membership** tab in the Channel panel.
- **The Membership tab** (signed in, channels with memberships): YouTube's "Join this channel"
  offer in VR: the channel's picture, each level with its price, its perks (with their badges
  and emoji) and its disclaimer, and the footnote. Joining stays on desktop: each level shows
  a greyed **Join on desktop** button. A creator card in Explore → Memberships opens it.
- For other sites (ARCHITECTURE.md): the Profile style's **'tiers'** page (plans or levels to
  join: each with a title, price, button, items with small pictures, a note).

## 0.94.6

### Fixed
- **Explore → Memberships** only offered "Creators for you" as a creators' pill: YouTube puts
  "Popular creators", "Trending content", "Up-and-coming" and "Loved by members" in one block
  of the page, and only its first shelf was read. Every shelf in a block is its own pill now
  (on every Explore page).
- **Creator cards** show the channel's banner behind its round picture (no more plain grey).

## 0.94.5

### Fixed
- **Memberships' creators didn't show signed in** ("Creators for you", "Popular creators",
  "Up-and-coming"): their cards carry the channel in a different encoded parameter then; the
  reader now looks in all of them.

## 0.94.4

### Changed
- **A video YouTube won't play** (e.g. members only) now shows its thumbnail on the screen,
  and the **Play** button is greyed out, besides the red line saying why.
- **The Channel panel follows the playing video:** while it shows the playing video's channel,
  it switches to the next video's channel when another video starts (unless you've gone to
  another channel, a search or a post in it).
- For other sites (ARCHITECTURE.md): a provider's `poster()` (pictures the screen shows in
  place of a video the site won't play) and the state's `playable`.

### Fixed
- The playing video's channel is read from the watch page when the player's data lacks it (a
  video YouTube won't play).

## 0.94.3

### Fixed
- **Podcasts' "All" pill** now shows square cards too: a list that's mostly podcasts uses the
  square layout, its few regular videos shown whole inside their square.
- **A video YouTube won't play** (e.g. one for channel members only) showed nothing in VR: the
  controls panel's line under the title now says why, in red ("Members only: join this
  channel on desktop to watch it." for members-only videos).

## 0.94.2

### Added
- **Square podcast cards:** a list of podcasts (Explore → Podcasts) shows square cards with
  each show's own square cover, a **Podcast** flag and its episode count (12 to a page);
  sections with regular videos (e.g. "Live now") keep the usual cards.
- **Memberships:** the creators to join ("Popular creators", "Up-and-coming") show as their own
  pills, as cards with the creator's round picture, name and monthly price; clicking one opens
  their channel. Joining stays on desktop.
- **Members only** flag (green) on videos for channel members only.
- For other sites (ARCHITECTURE.md): the card grid's **square layout** (`shape: 'square'`,
  Catalog's `perPageFor(shape)`).

### Fixed
- An Explore page whose "load more" sits at the end of its own section list stopped after its
  first page.

## 0.94.1

### Changed
- **Explore's pills show the whole shelf:** picking a section's pill (Live's "Live Now", Hype's
  "Top 100" ...) shows everything YouTube's "View all" leads to (its own page, loading more as
  you page through, or its playlist), not just the shelf's first cards.
- **More sections as pills:** a page's later sections (e.g. Gaming's game shelves, signed in)
  are read up front, so they're offered too.
- **News** shows its own tabs as pills: Top stories, Sports, Entertainment, Business,
  Technology, World, National, Health.

### Fixed
- **Mixes had no thumbnails** (Music): YouTube's mix art can't be drawn in VR (its image server
  refuses), so a mix shows its first song's thumbnail instead.
- The pointing ring round the selected tab or pill was cut at either end of a row that slides.

## 0.94.0

### Added
- **Explore's Live, Gaming, Music, Hype, Courses, Podcasts and Memberships tabs** (until now
  "Coming soon"): each shows YouTube's page of that name, with its sections as pills ("All"
  first, then e.g. Live Now, Recent Live Streams, Upcoming Live Streams on Live). Podcasts and
  Courses open as playlists. Shorts, Movies & TV and Learning are still to come.

## 0.93.4

### Fixed
- **Seams on 360° cubemap videos** (reported by [u/TehSuperFruitSnack](https://www.reddit.com/user/TehSuperFruitSnack) on Reddit and [@MinuteHistoryX](https://x.com/MinuteHistoryX) on X):
  thin lines along the cube's edges on YouTube's 360° "mesh"
  videos, with the glass look on. The cubemap is now read at full resolution (the glass's
  blurred copies of the video made the edges pick up their smallest one); regular 360° videos
  never had them.

## 0.93.3

### Changed
- The cinema screen's and 3D Cinema's icons are Material Symbols' **2d_2** and **3d_2** (the
  plain "2D" / "3D" lettering).

## 0.93.2

### Changed
- **The Format button** always says **Format**; its icon shows the chosen format (the format's
  name is in the menu).
- The cinema screen's icon is Material Symbols' **2d** (3D Cinema keeps `3d`).
- The Format menu names Cinema screen 3D side by side "Cinema 3D / side by side" again.

## 0.93.1

### Changed
- **The Format menu** shows each format's icon on the left of its row (as the Quality menu
  does), the same icons as the Format button.
- Cinema screen 3D side by side is called **3D Cinema** on the Format button (the longer name
  was too tight).

## 0.93.0

### Added
- **Cinema screen 3D side by side** (asked for by [@damics80](https://x.com/damics80)): a new format for regular (not VR180) 3D videos that put
  both eyes in one frame: the cinema screen gives each eye its half, in 3D, with the `3d` icon
  on the Format button (180° 3D side by side keeps its own). The screen takes one eye's shape:
  a 16:9 frame with each eye squeezed into half ("half side by side", the usual upload) shows
  at 16:9, a frame of two full pictures (wider than 2.5:1) at half its width. The glow and the
  glass behind the panels show each eye its own half too. Picked by hand in the Format menu.

## 0.92.3

### Fixed
- **Jump ahead** now follows YouTube's own Jump ahead pill: the button at the seek bar's end
  shows only while YouTube offers it (so not on videos without it, live streams or their
  replays), and clicking it clicks YouTube's pill, which jumps (the keyboard shortcut it sent
  before did nothing from VR). Greyed out while paused.

## 0.92.2

### Fixed
- **Videos didn't open from the Channel panel or History** while YouTube's page was on a
  channel page (VR started there, nothing playing yet): YouTube ignored the in-page
  navigation there. It's now sent from inside the page, which works on channel pages, Home
  and the watch page alike.
- **Floating menus:** the ticked row covered the pointing ring of the row next to it; the
  rings are drawn after all the rows now.
- **You → Channels sort pills** still didn't show: the sort choices sit deeper in YouTube's
  answer than the reader looked; it searches all the way down now.

## 0.92.1

### Changed
- **Jump ahead** moved to the end of the seek bar, where Skip ad shows during ads (the
  maintainer's choice): a button with the Diamond, "Jump ahead" and fast-forward; the seek bar
  shortens for it. It's hidden on live streams and greyed out while paused. (A generic slot:
  a site's `extras.seek` button, panel-ui.js.)

## 0.92.0

### Added
- **Jump ahead** (YouTube Premium) on the controls panel, right after +10 s: fast-forward over
  the **Diamond**. It jumps to the point most viewers skip to, as YouTube's own Jump ahead
  does (it sends YouTube's desktop shortcut, Ctrl + →, to the player). Usable while a video
  plays; not on live streams or during an ad. Without Premium it's greyed out with the purple
  Diamond. On videos YouTube doesn't offer Jump ahead for (Shorts, music, movies...) it does
  nothing.

### Changed
- The controls panel's buttons narrow a little when the site adds more buttons than fit the
  row, so it keeps its margins (one more site button on the right, Jump ahead, made it so).

## 0.91.0

### Added
- **1080p Premium** in the Quality menu (YouTube Premium's enhanced-bitrate 1080p, on videos
  uploaded at 1080p): its own row just above the plain 1080p, marked with the **Diamond** in
  YouTube red. Without Premium the row shows a purple Diamond and is greyed out (as YouTube's
  own menu upsells it). While it plays, the Quality button shows Full HD with the Diamond.
- For other sites (ARCHITECTURE.md): an icon can carry its own colour (`{ name, color,
  filled }`: symbols.js `drawIcon`), in menu rows and on the Quality button; a quality level
  can be `disabled`.

## 0.90.3

### Fixed
- **You → Channels:** the sort pills (Most relevant, New activity, A-Z) and the section flags
  (e.g. **Purchased**) never showed: they're read now from where YouTube's page really keeps
  them (the sort choices as list items that reload the list, the sections as titled shelves).

## 0.90.2

### Removed
- **The Posts pill in You → Subscriptions:** desktop YouTube's Subscriptions feed doesn't mix
  community posts in (checked signed in), so it always came up empty. Posts are still on each
  channel's Posts tab.

## 0.90.1

### Added
- **Channels sort pills:** You → Channels offers YouTube's own sort choices for the list (Most
  relevant, New activity, A-Z), the one it's sorted by chosen. Channels YouTube lists in a
  section of their own (e.g. **Purchased**, a channel you're a member of) carry that
  section's name as a flag.

### Fixed
- **3D side by side:** the glass panels showed the left eye's picture behind them in both
  eyes; each eye now sees its own half behind the glass too.
- **Floating menus** (the bell's, Format, Quality...) cut off the pointing ring round their
  first and last rows.
- The Channels list could stop after its first page when YouTube splits it into sections.

## 0.90.0

### Added
- **Your channels** (You → **Channels**, signed in): the channels you subscribe to, A to Z, with
  their round pictures, handle · subscribers and their notification setting. Click one to
  open it in the Channel panel.
- **The notification bell** on the Channel panel: once you're subscribed, a round bell button
  beside Subscribed opens a small menu with YouTube's choices (All, Personalized, None), the
  current one ticked; its icon shows which is on. The tick moves only when YouTube confirms.
- **Posts from your subscriptions:** You → Subscriptions has two pills, **Videos** (the feed)
  and **Posts** (the community posts mixed into it). A post that shares a video plays it;
  any other opens its channel's Posts tab.
- For other sites' panels (ARCHITECTURE.md): side panels can open a floating menu from one of
  their controls (`host.openMenu(control)`, the controller's `menu(control)`, choices as
  `{ type: 'menu' }` events) and reach another panel's controller (`host.panel(id)`); the
  Profile style has a round icon button beside its action button (`iconAction`) and
  `rectOf(id)`; a card can show a round picture (`fit: 'round'`). New icons: `diamond`,
  `fast_forward`, `notifications_off`.

## 0.89.0

### Added
- **3D side-by-side videos** (the VR180 ones spotted by [u/TehSuperFruitSnack](https://www.reddit.com/user/TehSuperFruitSnack)): a new format, **180° 3D side by side**, in the Format menu (and
  the video page's format picker). Some VR180 videos reach the browser with both eyes in one
  frame (left eye's picture on the left), which used to be stretched over the half sphere as
  one picture; this format gives each eye its half, in 3D. YouTube's data doesn't mark these
  videos, so pick it by hand when a VR180 video shows two pictures side by side. (Most 3D
  videos reach desktop browsers as one eye only and still play flat:
  [decisions/0002](docs/decisions/0002-site-player-only.md).)
- For other renderers: the glass backdrop's `uvX` option (the part of the frame a sphere
  backdrop covers, across), `formats.eyeSpans(fmt)`.

## 0.88.1

### Changed
- The Auto-hide tab's new switch is called **"Auto-hide while paused"** (was "Hide while paused"), so
  it says what it does.

## 0.88.0

### Added
- **Pull the trigger on empty space to hide everything at once** (suggested by [u/TehSuperFruitSnack](https://www.reddit.com/user/TehSuperFruitSnack)): the controls panel, the side
  toolbars, the search bar and the lasers go away without waiting for auto-hide (paused too).
  A press that closes a menu, a dialog or typing still only does that; the next one hides.
  Another pull, or pointing at a panel, brings them back. Panels set to stay up (the live
  chat) stay.
- **Settings → Auto-hide → "Hide while paused"** (suggested by [u/TehSuperFruitSnack](https://www.reddit.com/user/TehSuperFruitSnack); off by default, remembered): while on, the
  auto-hide waits also run with the video paused, so you can pause and take in a 180° / 360°
  scene with nothing in the way. The waits themselves are unchanged.

## 0.87.1

### Fixed
- Opening a video whose chat YouTube's page hasn't loaded yet (e.g. going from a stream without a
  chat replay to one with) showed "Couldn't load the chat" until you switched tabs. The chat now
  shows the loading indicator and tries again on its own (every 3 s, up to five times) before
  giving up.

## 0.87.0

### Added
- **Chat replays:** on a finished live stream that kept its chat, the Live chat panel plays the
  recorded chat along with the video (tabs: YouTube's "Top chat replay" / "Live chat replay").
  Each message appears when the video reaches the moment it was sent, so pausing stops the
  chat, and jumping back or ahead starts it again at the new place with the last minute of
  chat shown at once. It opens by itself as the live chat does. No typing, reactions or Top
  fans in replays, as on YouTube.

## 0.86.0

### Added
- **Settings → Safe zone → "Recenter resets panels"** (off by default, remembered): while on,
  recentering also puts the panels you moved back in their places, as before 0.84.0. The global
  reset turns it off.

### Changed
- The left D-pad's icon (show / hide the panels) is Material Symbols' **Bottom Panel Close**
  while the panels are up and **Bottom Panel Open** while they're hidden (was a single "call to
  action" icon).

## 0.85.0

### Changed
- **The side panels' move handle is a grab bar** beside each side's toolbar, on the video side:
  an upright pill with a drag handle, like the keyboard's and the controls panel's bars (so
  everything you can move is grabbed the same way), with a laser zone wider than it looks.
  Grip it to move the whole side. It replaces the Move button at the toolbar's end; the
  toolbars stand a little further out to make room.

## 0.84.2

### Changed
- **The grip's icon shows a hand** (Material Symbols' Back Hand) instead of recenter whenever the
  grip would grab rather than recenter: pointing at (or holding) a move bar or the side
  toolbars' Move handle, the keyboard's bar or resize corners, or the cinema screen's bar and
  corners.

## 0.84.1

### Changed
- **The side panels' move handle is on their toolbar** now: a **Move** button (four arrows) at
  the end of each side's toolbar, after a small divider; pointing at it grows its name like the
  others, and gripping it moves the whole side (the point you hold follows your hand). It
  replaces the bar under the panel, which was hard to find.

## 0.84.0

### Changed
- **Recenter keeps what you moved:** recentering turns the layout to where you're looking and
  brings your moved panels along, each where you put it relative to you: the controls panel
  (with the keyboard and Settings) and any side moved by its grab bar. It used to put them all
  back. Changing the Safe Zone or the panel size keeps them too; only the global reset (right
  stick held 3 s) puts them back in their places.

## 0.83.1

### Fixed
- Pointing at the **live chat while the other panels are hidden** (it stays up while you watch):
  the stick showed its seek icon instead of the scroll icon, and pushing it scrolled the chat
  *and* jumped the video ±10 s. The stick now belongs to a panel that stays, as to any shown
  panel: scroll icon, scrolling only.

## 0.83.0

### Added
- **Move the side panels:** a grab bar under each side's open panel (left and right). Grip it
  and move: the panel follows your hand and turns to face you, and its whole side comes along
  (the toolbar, and every other panel on that side opens there too). Recenter, a Safe Zone
  change or a new panel size puts the sides back. (`vr-panel.js` keeps a move per side;
  `orbiters-ui.js` `createGrabBar`; `math3d.js` `invertRigid`.)

## 0.82.1

### Fixed
- **Two text cursors:** clicking the search bar while typing in the live chat (or the other way
  round) left a cursor in the field you'd left, and a click on nothing then only cleared one.
  Now the field you leave stops typing as soon as another one starts (the shell sends it
  Escape), and the keyboard stays up through the switch.

## 0.82.0

### Added
- **Top fans** in the live chat: your **XP** in a 👑 pill at the right end of the chat's tabs
  (kept up to date as you chat); clicking it opens the **Top fans** list in the panel: rank,
  picture, name and XP, the top three with their badges, and your own row at the bottom with
  YouTube's line about it (refreshed every 30 seconds while open; ‹ goes back to the chat). The
  top three's **"#1" / "#2" / "#3" pills** now show before their names in the chat.

## 0.81.1

### Fixed
- The **Support on desktop** dialog cut its message off ("…") before the end: dialogs now
  show up to four lines of text, the card growing to fit (short ones, like "Unsubscribe?",
  stay as they were).

## 0.81.0

### Added
- **Typing in the live chat:** a message field with a **Send** button above the reaction
  buttons. Clicking the field brings up the VR keyboard; Enter or Send posts the message (it
  then appears in the chat), Escape or a click on nothing stops typing. YouTube's limit is kept
  (200 characters, an emoji counting as 10). Where you can't chat, YouTube's reason shows
  instead of the field.
- **Emojis on the VR keyboard:** a 😀 key opens pages of emojis (‹ › between pages), with the
  panel's own first: in the live chat, the channel's member emojis, shown as pictures in the
  field and sent as emojis.
- **Support on desktop** (live chat): a button beside the reactions opening a dialog with what
  the stream offers (Super Chat, gifts, memberships…) and where to pay for it: YouTube's own
  window, with the $ button under the chat.
- For the shell: `typeInto(on, { emojis })`, the dialog's text on two lines and `cancel: null`
  (an information dialog), the Info style's chat `input` and `support`.

## 0.80.0

### Added
- **Live chat reactions:** the stream's reaction buttons (❤ 😄 🎉) along the bottom of the Live
  chat panel; clicking one sends it to YouTube (at most one every half second) and lights the
  button a moment. Shown only when the stream offers reactions (signed in). Other viewers'
  floating reactions aren't shown yet. (Info style's `chat` content: `reactions`.)

## 0.79.1

### Fixed
- **Live chat** said "Couldn't load the chat" on both tabs: the watch page's view tokens load an
  empty chat page. The views' tokens now come from the chat frame beside the stream (the ones
  YouTube itself uses), or, when the page shows no chat, from the pop-out chat page.

## 0.79.0

### Added
- **Live chat** (reading): on a live stream, a **Live chat** panel opens on the right (its
  button, at the top of the right toolbar, shows only on live streams). It **stays up while
  you watch** when everything else fades. Tabs for YouTube's **Top chat** and **Live chat**
  views (the one you pick is remembered); new messages every 2 seconds. Messages show the
  author's picture and name (the owner on a yellow chip, moderators in blue with a wrench,
  members in green with their badge), custom and standard emojis inline, **Super Chats**,
  **Super Stickers** and **memberships** as coloured cards, YouTube's welcome notice, and the
  **pinned message** in a banner at the top. Scrolling back pauses the list ("Chat paused", as on
  YouTube) and a button shows how many new messages are waiting; it, or scrolling to the end,
  goes back to the newest. Deleted messages disappear. YouTube's AI "Chat summary" banner is
  left out. Not yet: chat replays (after a stream), reactions, typing.
- For other sites' panels (generic registry options, ARCHITECTURE.md): `available` (a side
  panel offered only some of the time: its toolbar button hides meanwhile), `autoOpen` (opens
  whenever it becomes available, the panel it replaced coming back after) and `stays` (doesn't
  fade with the rest); the Info style's `chat` content (`styles/chat.js`).

## 0.78.10

### Changed
- The **Quality menu** shows each quality's icons on the left (4K, 2K, Full HD, HD, below-HD,
  plus 60 fps where it applies), the same icons as the Quality button; the tick moves to the
  right end. (A generic menu option, `icons` on an item, popups-ui.js.)

## 0.78.9

### Changed
- The popup's "No VR headset found" message includes the Steam Frame's step: Streaming Status →
  your PC → Advanced → **Stream VR without game** (English and Spanish; the Frame's menu names are
  left in English).

### Documentation
- The README's **Get started** says how to get the Steam Frame ready: with SteamVR running,
  **Streaming Status** → your PC → **Advanced** → **Stream VR without game**, then open Chrome.
  Also in the troubleshooting table, the "What you need" table, the question issue form and
  `docs/hardware.md`.
- The README's "as soon as it's possible" roadmap and "What you need" table: **native Steam
  Frame support**, StreamXR running in the Frame's own Chromium browser (no PC) once that
  browser supports WebXR. Also in `docs/hardware.md` and `docs/whats-left.md`.
- The README's links to "What about Netflix, MAX and the others?" work again.

## 0.78.8

### Fixed
- When reading something from YouTube's page fails (e.g. after a YouTube update), the controls
  panel's chapters, "Most replayed" graph, audio tracks, ad, description, playlist and live state
  fall back to "none" as intended, instead of a missing value that could break the seek bar or
  Settings. (`youtubeData.cached(fn, ms, fallback)` now takes the fallback as an argument; the
  provider was setting it where `cached()` never looked.)

## 0.78.7

### Fixed
- The icons show when the extensions are **pinned** to the toolbar: both manifests now have an
  `action` with the icons (Chrome draws a pinned extension from it). StreamXR's tooltip says to
  open YouTube and click the VR button; clicking it does nothing else (Skip Helper 1.3.1).

## 0.78.6

### Added
- **Extension icons** for StreamXR (Material Symbols' Head Mounted Device) and the Skip Helper
  (Skip Next), in white on a YouTube Red rounded square, at 16, 32, 48 and 128 px (`icons/`,
  `skip-helper/icons/`; Skip Helper 1.3.0). `tools/icons/make-icons.html` draws them again.

## 0.78.5

### Changed
- The 2D Cinema **Distance** slider stops at 2.0 m (was 1.0 m): the screen always stays at least
  30 cm behind the VR panels (1.7 m away) instead of coming through them. A closer distance
  remembered from before moves back to it.

### Fixed
- The extension's description in `chrome://extensions` showed "360Â°" (a garbled character); it
  says "360°" again.

## 0.78.4

### Changed
- **Side panels fade with their toolbars**: an open left or right panel now fades out together
  with its side's toolbar, after the side toolbars' wait (Settings → Auto-hide → Side toolbars),
  instead of staying until the control panel hides. Pointing where they were brings both back.
  The Auto-hide hints say so.

## 0.78.3

### Fixed
- The Quality button's **60 fps** icon on 360° / VR180 videos: YouTube names their qualities
  with an "s" (for spherical) instead of a "p", e.g. "2160s60", which wasn't recognized.

## 0.78.2

### Changed
- The popup's "No VR headset found" message says what enables Enter VR: Chrome only looks for a
  headset when it starts, so connect the headset and start SteamVR, then close every Chrome
  window and open Chrome again (it said to start SteamVR and reload the page).

## 0.78.1

### Fixed
- The VR button in the player always looks enabled: it's now a copy of YouTube's Settings button
  (it was a copy of CC, which YouTube dims on videos without captions), keeps none of the copied
  icon's fill or opacity, and stays fully lit. It still sits where CC is.

## 0.78.0

### Added
- **Start VR from any page**: a VR button in YouTube's top bar, next to **+ Create**, on every
  page (Home, a channel, search results...). With no video playing the popup says so and VR
  starts anyway: pick a video from Explore, You or Search inside VR. The controls panel then
  says "No video playing", and Play, ±10 s, Captions and Save rest until a video opens.
- **YouTube's logo on the screen while no video plays**: the logo from YouTube's own top bar
  (red play button, white wordmark) on a dark 16:9 screen, with its glow; the video replaces
  it as soon as one opens.

### Changed
- The VR buttons and the popup use Material Symbols' **Head Mounted Device** icon (was a
  drawn goggles icon).

## 0.77.1

### Fixed
- **Captions on 180°/360° videos** sit lower (22° below the horizon, was 14° below where you
  looked) and stay put while you look around; once you look more than 25° to the side they
  glide smoothly back in front of you (about half a second) and settle, instead of
  jittering after every small head movement. They no longer follow your head up and down,
  and keep their place between caption lines.

## 0.77.0

### Added
- **Captions button** (left part of the button row): a menu of Off and the video's caption
  tracks. The chosen captions show in VR, TV style (white text on dark boxes): over the bottom
  of the 2D screen, or a little below your view on 180°/360° videos (following it lazily).
  With no tracks the button shows Closed Captions Disabled and is greyed out.
- **Save button** (right part): a scrolling menu of Watch later and your playlists, each
  ticked when the video is in it; a tap adds the video or takes it out (once YouTube
  confirms; the menu stays open). The bookmark is filled when the video is saved anywhere.
- Floating menus can scroll (the stick, or a trigger drag), with a scroll bar.

### Changed
- The controls panel is wider (1216 px, was 1024) for the two new buttons.

## 0.76.3

### Changed
- The glow's defaults: on, **Glow strength 100%** (was 60%) and **Glow length 80%** (was
  35%). Settings you changed yourself stay; Default buttons and the global reset give the
  new values.

## 0.76.2

### Changed
- **Glass shows the cinema screen's glow**: where a panel's glass is past the screen's edge
  (the search bar above it, a toolbar beyond its side), it shows the glow there, blurred,
  instead of only the dark room, so the search bar reads as glass like the side toolbars.

## 0.76.1

### Added
- **Glow length** (Settings → 2D Cinema): how far the glow reaches out from the screen, 10-80%
  of its height (default 35%), with a Default button; remembered.

### Changed
- The Settings panel is taller (600 px, was 520) so the 2D Cinema tab's six rows fit.

## 0.76.0

### Added
- **Glow around the cinema screen** (on by default): a soft light just outside each edge in
  the colors of the picture at that edge, following the rounded corners and the curve, and
  changing with the video. Settings → 2D Cinema → **Glow** (on / off) and **Glow strength**
  (default 60%), remembered. One extra quad behind the screen, reading the blurred copies
  of the video the glass look already makes (WebGL 2).

## 0.75.0

### Added
- **Buffer on the seek bar**: the track past the playback position is solid as far as the
  video is loaded and faded beyond it (not on live streams or ads).
- **Rounded corners on the cinema screen**: 2D videos show as a rounded rectangle (radius
  2.5% of the screen's width, curved or flat).

## 0.74.2

### Fixed
- **Your channel** only offers the chips your channel has (from its tabs): with no live
  streams there's no Live chip, instead of one showing your videos.

## 0.74.1

### Changed
- **Your channel** shows your channel inside the You panel (right), instead of opening the
  left Channel panel (the left side stays about the playing video): its videos, newest
  first, with chips for Videos, Shorts, Live and Playlists.

## 0.74.0

### Added
- **You** panel (right toolbar, the Person icon): Subscriptions, Your channel (opens the
  Channel panel on your own channel), History, Playlists, Watch later and Liked videos,
  moved here from Browse, and Movies & TV (Coming Soon).
- **Sliding rows**: a row of tabs or chips too long for its panel slides along while you
  point near either end (faster nearer the end); its hidden ends fade out. Tabs keep their
  full size instead of shrinking. Home shows **all** of YouTube's topic chips this way.
- "Coming Soon" pages: the text with the Construction icon, in the middle of the panel.
- Icons: Construction, Music note, Fire (Hype), Newspaper, Lightbulb, School, Podcasts,
  Membership card, Smart display (Shorts).

### Changed
- **Browse is now Explore** (the Explore icon): Home (with its chips) first, then YouTube's
  Explore list: Shorts, Music, Movies & TV, Hype, Live, Gaming, **News** (works), Learning,
  Courses, Podcasts, Memberships (the others: Coming Soon).

## 0.73.3

### Changed
- The **Vibration** switch is back in Settings → Appearance. While no controller can
  vibrate (the Steam Frame's in Chrome), it's greyed out and off, with the note "Haptics are
  not supported on these controllers yet".

## 0.73.2

### Changed
- The **Vibration** switch only shows when a controller can vibrate. Chrome gives the Steam
  Frame's controllers no vibration API (seen in 0.73.1's Details), so it stays hidden there;
  it turns up by itself if a later Chrome adds one.

## 0.73.1

### Fixed
- **Vibration**: when the browser doesn't give a controller WebXR's `pulse()`, the buzz
  tries the Gamepad API's `vibrationActuator` instead. The popup's Details shows, per
  controller, which vibration APIs it has and how the last buzz went (`haptics`).

## 0.73.0

### Added
- **Panel size** (Settings → Appearance): 80-130%, remembered. Text, buttons and panels
  grow or shrink together, and the layout around the Safe Zone follows.
- **Vibration** switch (Settings → Appearance): turns off the controllers' buzz on pointing
  and clicking. On by default.
- **Momentum scrolling**: let go of a trigger drag while it's moving and the text keeps
  scrolling, slowing down; any trigger press or the stick stops it.

### Changed
- **Bigger targets**: small controls (chips, tabs, switches, page arrows, the seek bar)
  can be hit from a little way off, up to Android XR's 56 dp; the nearest one wins. They
  look the same.
- **Whole panels move without bouncing**: showing / hiding the panels, opening a side
  panel, the toolbars, the search bar and the keyboard swap ease in without overshooting.
  The floating menus keep their small bounce.

## 0.72.2

### Changed
- The left toolbar's **Channel** button uses the Material Symbols **Account Box** icon.

## 0.72.1

### Changed
- **Idle controllers are fairly see-through**: they fade to 20% opacity (80% see-through),
  instead of 85%.

## 0.72.0

### Changed
- **Right controller buttons swapped**: **A** plays / pauses, **B** brings up the keyboard
  (and puts it away). (B, X and Y arrive as one button on the Steam Frame, so X and Y open
  the keyboard too.) The help lines say so.
- While the keyboard is up, the keyboard button's icon is **Keyboard Hide** (it puts it away).
- **Idle controllers stay almost solid**: they fade to 85% opacity (15% see-through), up
  from 55%.

## 0.71.1

### Changed
- **A still controller's laser goes out** once its wait (Settings → Auto-hide → Lasers) is
  up, instead of only going see-through; moving the controller or pressing anything brings
  it back.
- **Idle controllers stay more visible**: they fade to 55% opacity (45% see-through), up
  from 35%.

## 0.71.0

### Added
- **Settings → Auto-hide** (new tab): how long each part waits, unused, before it hides or
  fades, each a slider from 1 s to 30 s or **Never**, with a Default button: the **control
  panel** (with the side panels and the lasers; 6 s, while a video plays), the **side
  toolbars** (3 s), the **search bar** (3 s, now on its own timer), the **controllers** and
  the **lasers** (3.5 s each, when the controller is held still; the laser now has its own
  wait). Remembered; the global reset puts them back.

### Changed
- Settings tabs show every row that fits (they showed at most three).

## 0.70.0

### Added
- **Idle controllers fade**: a controller left still for 3.5 seconds (no movement, no
  button, touch or stick) fades to 65% see-through, its icons and its laser beam with it;
  moving it or pressing anything brings it back at once. You see a faded controller, not
  its insides.

### Fixed
- The trigger's and the grip's icons sit a little further out, so they no longer cut into
  the trigger and the grip.

## 0.69.0

### Changed
- **Controller icons in Material 3 Expressive**: each button's icon is now a Material
  Symbols icon on a round tonal button in the colour theme's button color (white with the
  YouTube theme, pink with Material 3), instead of the hand-drawn white shapes on dark
  discs: play / pause, keyboard, the laser (trigger), the panels (left D-pad), recenter
  (grip), −10 s / +10 s (stick; ↕ while it scrolls, a book while it turns pages). The
  hold-to-reset countdown is an M3 Expressive progress ring in the theme's red. They
  follow a change of colour theme at once.

### Added
- **The trigger brings the lasers back**: with the panels hidden (auto-hide or the left
  D-pad), pulling a trigger shows them again, and the lasers with them.

## 0.68.2

### Fixed
- **American English** in the interface: Settings → Appearance → **Colors** (was
  "Colours"), "The panels' color theme", the note above it, and the Safe zone's "Its
  center, above or below eye level". The README and CONTRIBUTING follow suit, and
  CONTRIBUTING now says the English tables are in American English.

## 0.68.1

### Changed
- The **YouTube** colour theme is the default (and what the global reset goes back to);
  Material 3 stays a choice in Settings → Appearance → Colours. A theme you chose stays
  as it is.

## 0.68.0

### Added
- **Colour themes**: Settings → Appearance → **Colours** chooses between **Material 3**
  (today's look, the default) and **YouTube** (YouTube's own dark look: YouTube Red
  accents as now, white buttons with Almost Black text, Almost Black panels, white text,
  blue links). It changes at once, is remembered, and the popup follows it too. The global
  reset goes back to Material 3. (A site offers its themes; the shell lists them.)

### Changed
- The Settings panel is taller (520 px, was 390), giving its rows more room.

## 0.67.2

### Changed
- **The Quality button shows icons** instead of the name (which was cramped): 8K, 4K, 2K
  (1440p), Full HD (1080p), HD (720p), or "high quality off" below 720p; on a 60 fps video
  the resolution icon sits smaller and higher with the 60 fps icon under it. The full name
  ("1080p60") is in its menu.
- **The controls panel's menus have the glass look** (the volume slider's card too); with
  the glass off they keep their solid look and soft shadow.
- **Only glass shines**: the bright rim along glass edges is no longer drawn along solid
  things on a surface, so a toolbar's grown name pill (and a solid toolbar) doesn't get a
  glass shine.

## 0.67.1

### Fixed
- **Quality names show the frame rate**: "1080p60" on a 60 fps video (YouTube's own names
  from the player, where it gives them), on the Quality button and in its menu.
- **Long menus fit**: rows get shorter when there are many choices (Premium's speeds up to
  4× overflowed the Speed menu).

### Changed
- **More glass**: the dialog has the panels' glass look, and the side toolbars and the
  search bar get the glass treatment too (the blurred video where they're see-through, and
  the shine along their edges).

## 0.67.0

### Changed
- **Floating menus** (docs/Spatial-Layout.md, Android XR's popup level): the controls
  panel's Quality, Speed and Format menus and the Volume slider no longer replace its
  button row. They open as a Material 3 menu card floating just in front of the panel,
  rising from the button you pressed (which stays highlighted while it's open): one row per
  choice, the current one ticked. Choosing, pressing the button again, or clicking on
  nothing closes it. (Their Back button is gone.)
- **Unsubscribing asks in a dialog**: "Unsubscribe from <channel>?" with Cancel and
  Unsubscribe, floating in front of everything with the rest dimmed behind it (Android XR's
  dialog level), rising in without bouncing. A click anywhere off it cancels. This replaces
  the two-click "Unsubscribe?" button, on the controls panel and in the Channel panel.

## 0.66.3

### Changed
- The search bar has the glass look of a side toolbar: see-through while there are no
  results, turning solid (fading) once the results panel opens, and back when it's
  cleared.

## 0.66.2

### Changed
- The search bar fades out with the side toolbars (after half the auto-hide time, 3 s,
  while the video plays) instead of with the controls panel; pointing at anything brings
  it back. A search's results panel stays until everything hides.

## 0.66.1

### Fixed
- Clearing the search bar (×) stops typing too, instead of leaving the caret in front of
  the "Search YouTube" placeholder (the keyboard goes away if it came up by itself). The
  same for a channel's search.

### Added
- **Clicking on nothing lets go:** a trigger click where there's no panel, button or
  handle stops typing (as Escape does; the keyboard goes away if it came up by itself) and
  closes an open menu on the controls panel.

## 0.66.0

### Changed
- **Search moved to the top** (docs/Spatial-Layout.md): a search bar in the middle, just
  above the Safe Zone, always there while the panels are up. While you type, YouTube's
  suggestions drop down from it; the results open in a **panel in the middle** of the
  Safe Zone (made a little smaller if the zone is too short for it), and go away when you
  clear the search bar (×). Search is no longer on the right toolbar (Up Next and Browse
  remain).
- **The VR keyboard comes up by itself** when you click a text field (the search bar, or
  a channel's search), in the controls panel's place, and goes away again when you search
  or press Escape. If you brought it up yourself (A), it stays until you put it away.

## 0.65.2

### Fixed
- A side toolbar's look now follows its side's panel, not the laser: solid while a panel
  is open on that side (it stands over that panel's edge), the glass look while none is;
  it fades between the two as the panel opens or closes, and stays solid while switching
  panels on that side.

## 0.65.1

### Changed
- The side toolbars have the glass look again while collapsed; they turn solid only while
  a name grows out over the panel (fading between the two), so the panel's edge still
  doesn't show through then.

## 0.65.0

### Changed
- **Safe Zone defaults** are now the ones set in the headset: width 50%, height 45%,
  position 1% below eye level.
- **Toolbar order**, top to bottom: Description, Comments, Channel (left); Search, Up Next,
  Browse (right).
- **Browse** has its own icon (Material Symbols' "browse") instead of the house.
- **The side toolbars are solid**, so the edge of the panel behind them no longer shows
  through, and they **fade out after half the auto-hide time** (3 s instead of 6 s) while
  the video plays; pointing at anything (where they are, too) brings them back.

## 0.64.0

### Changed
- **A new layout around the video** (docs/Spatial-Layout.md, YouTube's own XR layout),
  placed against the Safe Zone, which keeps the video clear. Everything sits 1.7 m away
  (was 1.0 m), sized so text looks as big as before, each piece turned to face you:
  - **The controls panel** in the middle, just under the Safe Zone (the keyboard takes
    its place, hanging from the same top edge).
  - **Left of the zone:** Description, Channel and **Comments**; **right:** Up Next,
    Browse and Search. One panel open on each side at once (which one is remembered; the
    first time, Description and Up Next).
  - **Each side has its own toolbar** (an upright Material 3 floating toolbar) standing on
    the Safe Zone's edge, over its panel's inner edge. Pointing at an icon grows its name
    out over the panel; clicking opens that panel, or closes it if it's open. The toolbar
    between the controls and the panel is gone.
  - **Settings** opens from a **pill** on top of the controls panel, rising above it as a
    popup in front of everything.
  - Changing the Safe Zone moves everything with it at once.
- **Comments are their own panel** (left toolbar), no longer a tab of Description.
- The side panels are **narrower and taller** (about 35° × 43°): Up Next, Browse and
  Search show 3 × 3 cards of the same size as before; Channel's sort chips move under its
  tabs so the tabs keep their names.
- Tabs that can't fit their names show icons for the ones not chosen (Browse in the
  narrower panel); text-only tabs that still don't fit are shortened with "…".

## 0.63.0

### Added
- **The Safe Zone** (docs/Spatial-Layout.md): the part of your view the coming spatial
  layout will be placed against. Settings → **Safe zone** (new tab) sets it as shares of
  what your headset shows: **Width** (of the horizontal field of view, default 90%),
  **Height** (of the vertical one, default 75%) and **Position** (its centre above or below
  eye level, default 5% below), each with a Default button. Beside each slider: the share
  and the angle it comes to on your headset; the tab's note gives the headset's field of
  view (both eyes together, read from WebXR). While the tab is open, an outline (with a
  small cross at its centre) shows the zone around you, fixed where you last recentered.
  Remembered; the global reset puts it back. Nothing is placed by it yet.

### Changed
- Settings sliders: a value too long for the space before the Default button is drawn a
  little smaller instead of running under it.

## 0.62.0

### Added
- **Motion, part 2: opening and closing ease** (docs/Materials-Redesign.md, step 5),
  with Material 3 Expressive's calmer "default spatial" spring:
  - A panel above the toolbar grows up from it and fades in; closing it folds it back down;
    switching panels folds one away while the other unfolds. (On entering VR the open panel
    grows in too.)
  - The keyboard and the controls panel cross-fade in their shared place when you press A,
    and the panels above rise with the taller keyboard instead of jumping.
  - Hiding and showing all the panels (left D-pad, or auto-hide while the video plays)
    fades and slightly shrinks them instead of popping.
  - The controls panel's menus (quality, speed, format, volume) and the button row coming
    back ease in: they fade in and rise into place.
  - What the laser can click follows the real state at once; only the look eases.

## 0.61.1

### Fixed
- On the controls panel, the white ring around Like is whole again where it meets Dislike:
  the rings are now drawn after all the buttons, so a neighbour drawn later can't cover
  part of one.

## 0.61.0

### Added
- **Motion, part 1: press and hover animate** (docs/Materials-Redesign.md, step 5), with
  Material 3 Expressive's springs. Pressing a button, a keyboard key, a chip, a card, a
  Settings choice or the controls panel's buttons squares its corners and springs back with
  a little bounce, the pressed tint fading in and out; the white ring and the hover tints
  fade in (about 0.1 s) and out instead of switching. Switches' handles and sliders grow
  smoothly while pointed at. Panels redraw every frame only while something is easing.

## 0.60.0

### Added
- **A "Glass panels" switch in the popup**, above Enter VR, so the glass can be turned off
  before entering VR (e.g. on a PC where VR stutters). It's the same setting as Settings →
  Appearance in VR: VR reads it again each time it starts, and the popup shows what was
  chosen in VR.

### Changed
- The glass's default tint is now **43%** (was 54%), settled in the headset. A tint you
  set yourself is kept; Default (or the global reset) gives 43%.

## 0.59.0

### Added
- **The glass look** (docs/Materials-Redesign.md, step 4): the panels, the toolbar and the
  keyboard show the video behind them, blurred, under their tinted background, with a
  fine frosted grain and a light rim along their top edge. It works for every format: the
  360° / 180° sphere, YouTube's cubemap and the cinema screen (flat or curved; around the
  screen the panels show the dark void). On by default.
- **Settings → Appearance** (a new tab, palette icon): **Glass** on / off, and a **Tint**
  slider (Clearer to Darker, 20-90%, default 54%) with a Default button, so you can tune it
  live. Both remembered; the global reset (hold the right stick) puts them back.

### Changed
- The Previous / Next hover card uses the panels' background (no glass: it floats in front
  of the controls panel, so it shows the panel through its tint instead).

## 0.58.0

### Changed
- **The "Watch in VR" popup in Material 3 Expressive** (docs/Materials-Redesign.md, step
  3.5), in the same colours as the VR panels: a rounded dark panel with the red goggles by
  its title; the format picker as a rounded field with a "Format" label; "See your room" as
  a switch; **Enter VR and Exit VR as a big YouTube-red button** with the goggles; errors in
  a dark-red box; the controller help folded into a **Controls** section (like Details), so
  the popup is about half as tall; Details' buttons as outlined pills.
- **The popup closes itself once VR has started** (open it again for Exit VR). If VR can't
  start, it stays open and says why.
- The popup asks the page for the site's Material 3 palette (a new bridge message), so its
  colours always match the panels.

## 0.57.0

### Changed
- **The VR keyboard in Material 3 Expressive** (docs/Materials-Redesign.md, step 3.4), as
  chosen from the mock-up ("neutral letters"): letters, digits, symbols and the space bar
  on calm dark-grey keys; Backspace, Shift, ?123 / ABC and Hide pink; Enter YouTube red
  with ↵ before its name; Shift YouTube red while on (a bar under it for caps lock).
  Backspace, Shift and Hide are Material Symbols. Keys square up while pressed and get the
  white ring when pointed at. The header has a keyboard icon before "Typing into …", the
  background matches the panels, and the grab bar is the controls panel's small pill with
  a handle (red while moving the keyboard).

## 0.56.1

### Fixed
- The Channel panel's videos (and Browse and Search) now show the loading indicator, with
  "Loading…" / "Searching…" under it, while their first page loads, instead of the text
  alone. The indicator redraws about 30 times a second while it shows (the Channel panel's
  did 10), so it turns smoothly.

## 0.56.0

### Changed
- **Description and Channel in Material 3 Expressive** (docs/Materials-Redesign.md,
  step 3.3, last part), finishing the panel restyle:
  - Both have the new dark panel background.
  - **Channel's header:** Subscribe is YouTube red like on the controls panel, Subscribed
    pink, "Unsubscribe?" dark red; the name in the bolder title style. The featured video
    gets a tile and the white ring when pointed at.
  - **Description:** links, timestamps and chapter times in light blue; chapters as tiles,
    the current one tinted and outlined in blue; the current transcript line tinted;
    round pink page arrows; the white ring on whatever you point at.
  - **Comments and posts:** Top / Newest as chips; the creator's name on a pink pill;
    👍 👎 💬 as Material Symbols (filled when on); "Show more replies" and the replies
    button (now with an arrow icon) get the white ring; poll choices too.
  - **Loading:** the Material 3 Expressive loading indicator, a red shape that turns and
    morphs, replaces the spinner everywhere (panels and over the video while it buffers).
  - Every remaining hover and press uses the M3 state layers (no more blue press tint).

### Removed
- The old hand-drawn thumb, speaker and skip glyphs (unused since the controls panel moved
  to Material Symbols in 0.52).

## 0.55.0

### Changed
- **Browse, Search, Up Next and the Channel grids in Material 3 Expressive**
  (docs/Materials-Redesign.md, step 3.3, second part):
  - Video cards have no tile at rest (like YouTube); the one you point at gets a tile and
    the white ring. Thumbnails have rounder corners, the duration sits on a dark pill, and
    the watched bar is YouTube red.
  - Filter and sort chips are rounded rectangles: the chosen one pink with a ✓, the others
    outlined.
  - Browse's tabs have icons (Home, Subscriptions, History, Playlists, Watch later, Liked
    videos), and stay inside the panel when space is short.
  - The search field is a rounded pill with 🔍, outlined in YouTube red with a red cursor
    while typing; its Search button is YouTube red; the suggestions drop down as a menu.
  - Page arrows, the Channel's search button and back buttons are round pink buttons.
  - Browse, Search and Up Next have the new dark panel background.

## 0.54.0

### Changed
- **Settings in Material 3 Expressive** (docs/Materials-Redesign.md, step 3.3, first part):
  tabs with icons (Playback, Audio, 2D Cinema, Laser, Keyboard, Language) spread across the
  panel, the current one underlined in YouTube red; each setting's explanation under its
  name, its control on the right; YouTube-red switches with a ✓; the red and pink sliders
  of the controls panel; Default buttons as pink pills with ↺ (wider when a language needs
  it); round pink ‹ › arrows; audio tracks as pink buttons, the playing one deep red with a
  ✓. The white ring shows what the laser points at.
- **Every panel's tabs** (Description, Up Next, Browse, Search, Channel) in the same style:
  the current tab underlined in YouTube red, the pointed-at one with a faint tint and the
  white ring.

### Removed
- The "On" / "Off" words next to the old switches (and their strings).

## 0.53.3

### Fixed
- Clicking another toolbar icon now animates like pointing at one (about 0.2 s): the deep
  red and the name fade and fold away from the panel that closes while they come in on
  the one that opens, instead of switching at once.

## 0.53.2

### Fixed
- Moving the laser from one toolbar icon to the next no longer makes the whole bar widen
  and shrink back: the expansion is handed from one icon to the next, so the bar stays
  wide (its width only eases between the two names' widths), and it shrinks back only
  when the laser leaves the toolbar. The gaps and rounded ends of the bar count as the
  nearest icon, so crossing them doesn't collapse it.

## 0.53.1

### Fixed
- The toolbar's icons now always expand at the same speed (about 0.2 s). The row only
  redraws when something changes, so the first step of an expansion counted all the time
  since the last redraw and could finish at once; now an expansion starts from zero and
  one redraw advances it by at most 50 ms.

## 0.53.0

### Changed
- **The chevron row is now a Material 3 Expressive toolbar** (docs/Materials-Redesign.md,
  step 3.2): a rounded bar of icons (Description, Channel, Search, Browse, Up Next,
  Settings). The open panel's icon is deep red with its name beside it; the one you point
  at turns pink with the white ring and smoothly expands to show its name, staying under
  the laser while it grows. Sites give each panel an icon in their registration.

## 0.52.0

### Changed
- **The controls panel in Material 3 Expressive**, the first restyled part of the redesign
  (docs/Materials-Redesign.md): pink buttons with Material Symbols icons and small labels
  (value under each: 1080p, 1×, 80%, Cinema ...); a bigger, YouTube-red play / pause; the
  seek bar and volume as thick sliders (red played part, gaps at chapters); Subscribe and
  Like in YouTube red, Like / Dislike joined; menus as buttons with the current one ticked;
  LIVE as a red chip; a white ring around whatever the laser points at, and buttons square
  up while pressed. Colours: YouTube's Material 3 palette in the "Fidelity" variant with
  the pink and the deep red swapped, plus YouTube's exact red for the accents. The other
  panels don't change yet.

## 0.51.0

### Changed
- Material 3 palettes are now made when VR starts from one seed colour (YouTube: YouTube
  Red), by **Google's Material Color Utilities**, bundled in `third_party/` (Apache 2.0; the
  project's one library). About 0.4 ms per palette; the result equals 0.50.1's tables, so
  nothing looks different. It also makes dynamic colour possible later (e.g. a palette from
  the video's thumbnail).

## 0.50.1

### Added
- Under the hood, step 2 of the redesign: YouTube's **Material 3 palette** (the dark scheme
  from YouTube Red, generated with Google's own colour library) ships in its provider, and
  the core has Material 3's default palette for other sites. Not drawn yet: nothing looks
  different.

## 0.50.0

### Changed
- Under the hood, the first step of the Material 3 Expressive redesign
  ([docs/Materials-Redesign.md](docs/Materials-Redesign.md)): every colour the panels draw
  now comes from design tokens named by Material 3 colour role (`vr-panel/tokens.js`,
  replacing `theme.js`), including YouTube's card flag colours. Nothing looks different
  (checked pixel for pixel against 0.49.2). The glass tint for later (62%) is one setting
  there.

## 0.49.2

### Added
- **Passthrough, ready for when browsers offer it:** a "See your room (passthrough)"
  checkbox in the popup (remembered; off by default; the global reset turns it off). When
  the browser offers a see-through session, StreamXR asks for one and your room shows around
  the video and the panels instead of black. Today desktop Chrome with SteamVR doesn't
  (checked on the Steam Frame), so it's greyed out with a note saying why, and VR works as
  before.

## 0.49.1

### Added
- The popup's **Details** report whether the browser offers camera passthrough
  (`passthrough.immersiveAr`), for the planned glass look.
- **Material Symbols icons** (`src/core/page/vr-panel/symbols.js`): 81 icons from Google's
  Material Symbols (Rounded, outlined and filled), ready for the Material Design 3 redesign;
  nothing uses them yet. Apache 2.0 license in `third_party/material-symbols/`.

## 0.49.0

### Changed
- **Renamed to StreamXR** (from StreamVR). Your settings move over by themselves the first
  time they're read (cinema screen, laser, keyboard, language, the open panel and tabs).
- The **Skip Helper** is now "StreamXR Skip Helper for YouTube" (1.2.0): reload it together
  with StreamXR, or Skip ad in VR stops working (their messages were renamed too).
- Under the hood, getting StreamXR ready to fit into a bigger "BrowseXR" one day
  ([docs/Future-Plans.md](docs/Future-Plans.md)); watching works exactly as before:
  - the code is split into `src/core/` (the VR interface) and `src/streamxr/` (the video
    player), next to `src/sites/`;
  - a **site registry**: each site registers its provider, and one generic entry point
    picks the page's site (YouTube's own `main.js` is gone);
  - a **media source** gives the session its frames (today the site's `<video>`);
  - StreamXR's words (formats, popup, 2D Cinema) have their own string tables, so a
    translation is now three files (CONTRIBUTING.md, "Translating").

## 0.48.1

### Added
- **Spanish (Español)** for testing the translation system: all of StreamVR's own words.
  Not yet reviewed by a native speaker.

### Changed
- The Settings panel no longer shows the current format in its top-right corner (the tabs
  reached it). The 2D Cinema tab says it instead ("Now: 360°"); the controls panel's
  Format button shows it as always.
- Words too wide for their space (row names and Default buttons in Settings, the skip-ad
  button) are drawn smaller to fit, and cut with "…" as a last resort.

## 0.48.0

### Added
- **Ready for translation:** every word StreamVR writes itself (the controls panel, the
  keyboard, every chevron panel, the popup and the player's VR button) now comes from
  string tables, in English for now. Contributors add a language by copying two files and
  translating them (CONTRIBUTING.md, "Translating"); words left out show in English.
- **Settings → Language:** the language of those words, ◀ ▶ through your browser's and every
  language that has a table, with a Default button back to your browser's. Remembered; the
  global reset sets it back. By default it follows the browser.

### Changed
- Button words too long for a controls panel button (in other languages) are drawn smaller
  to fit.
- "1 videos" on a one-video playlist card now reads "1 video".

## 0.47.0

### Added
- **Global reset:** hold the right stick down (click it) for 3 seconds to put every
  adjustable setting back to its default: the cinema screen's size, distance, height and
  curve, the laser steadiness, and the keyboard's style, language and size. The video and
  the panels are then recentered in front of you at their default places. While you hold,
  the stick's icon becomes a 3-2-1 countdown with a blue ring filling around it; a ✓ and a
  buzz say it's done. Letting go early cancels it. Which panel is open and the tabs you
  were on are kept.

## 0.46.0

### Added
- **Search inside a channel:** a 🔍 button at the end of the Channel panel's tabs (on
  channels YouTube lets you search). It turns the tab row into a search box: type with the
  VR keyboard, Search, and the channel's matching videos fill the grid; × clears, ‹ goes
  back to the tab you were on.

## 0.45.0 – 0.45.1

### Added
- Settings: a **Keyboard** tab for the VR keyboard's **style** (QWERTY, AZERTY, QWERTZ,
  Dvorak, Colemak) and **language** (English (US / UK), Español, Français, Deutsch,
  Italiano, Português (Brasil)), each stepped with ◀ ▶; **Default** goes back to your
  computer's keyboard and your browser's language. Remembered.
- A language's keys are those of its own keyboards (0.45.1): its punctuation keys and what
  Shift gives (Spanish º ' ¡ ç ñ, Shift ¿ ª and !"·$%&/()=; UK £ on Shift+3; French
  AZERTY ² ) ù $ *, Shift on the digits & é " ' ( - è _ ç à; German, Italian and
  Portuguese likewise). The symbols page shows its currency (€, £ or $) and ends with its
  accented letters and the other currencies.

### Fixed
- Changing the language lost € and £ from the symbols page, and Spanish ¡ and French ç
  were only on the symbols page. (0.45.1)

## 0.44.0 – 0.44.2

### Added
- **Search suggestions:** while you type in the Search box, YouTube's suggestions drop down
  under it (the part you haven't typed in bold); click one to search for it.

### Fixed
- Suggestions didn't show in the headset: they waited on a page timer, which Chrome can
  hold back while you're in VR. They're now timed by the VR frame loop. (0.44.1)
- The same could slow the Transcript tab's loading and the format re-check after a new
  video or an ad; their waits now keep time in VR too. (0.44.2)

## 0.43.0 – 0.43.1

### Added
- **VR keyboard.** Press **A** on the right controller to bring it up: it takes the
  controls panel's place and angle, and the controls panel is hidden; the chevron panels
  stay up above it. A again, Hide, or the left D-pad brings the controls panel back in the
  same place. The two share one place: moving either one by its bar moves both. (0.43.1;
  in 0.43.0 it was a separate panel.) Click its keys with the laser and trigger to type
  into the text box you clicked (Search); holding a key repeats it. Shift (tap twice for
  caps), "?123" for symbols, Hide. It follows the computer's keyboard layout when Chrome
  can tell it (else QWERTY English (US)), and names the language on the space bar. Grip a
  bottom corner to resize it (the size is remembered).

### Changed
- **B** on the right controller is play / pause (A was too); its icon moved to B.

## 0.42.0 – 0.42.1

### Added
- **Search panel**, a new chevron between Channel and Browse: a search box on top and the
  results below (paging, more loading as you go). Click the box and type, then Enter or
  Search; × clears the search (text and results, 0.42.1), Escape stops typing. For now
  you type on the computer's keyboard (YouTube's own keyboard shortcuts are held back
  while you type); the in-VR keyboard comes next.

### Fixed
- Typing into Search could pause the video (k, Space): the panels auto-hid while you typed,
  letting the keys through to YouTube. Typing now keeps them up, and each key's release
  is held back too. (0.42.1)

## 0.41.0

### Added
- **Most replayed:** while you point at or drag the seek bar, a soft graph above it shows
  which parts of the video people rewatch most, as on YouTube (on videos that have one).

## 0.40.0 – 0.40.1

### Added
- **Posts: comments, likes and polls.**
  - Each post has 👍 (with its likes), 👎 and 💬 (with its comment count).
  - 💬 opens the post with its comments under it: Top / Newest, replies, 👍 / 👎 on
    comments and the creator's ❤, more loading as you scroll. "‹ Posts" goes back to the
    feed where you left it.
  - Signed in: like / dislike a post and vote in its poll (click your choice again to take
    the vote back); after voting, each choice shows its share as a bar.

### Changed
- Internal: the comment list is shared by the Description panel's Comments tab and the
  Channel panel (`styles/thread.js`). No visible change in Comments.

## 0.39.0 – 0.39.1

### Added
- **Channel panel: Posts, Store and About tabs** (when the channel has them).
  - Posts: a scrolling feed of the channel's posts with their pictures, polls and attached
    videos (click one to play it); more load as you scroll.
  - Store: the channel's products, to look at (buying leads off YouTube), each listed
    once even when the store's shelves repeat it. (0.39.1)
  - About: the full description and details (joined, country, views, videos, subscribers,
    links), scrolling.

### Changed
- When a channel has many tabs, they shrink to fit beside the sort buttons.

## 0.38.0

### Added
- Settings: a **Laser** tab with a Steadiness slider (Off to Steadiest, with a Default
  button) for the laser smoothing; your choice is remembered.

## 0.37.0

### Added
- **Steadier lasers:** hand tremor is smoothed out of the pointing, clicks and anything
  you hold (moving the controls panel, moving or resizing the cinema screen). Fast moves
  still follow at once. Tunable as `laserSmoothing` in `vr-panel/config.js`.

## 0.36.0

### Added
- Video cards show how much of a video you've watched: a red bar along the bottom of the
  thumbnail, as on YouTube (signed in).

## 0.35.0 – 0.35.3

### Added
- **Browse panel: History, Playlists, Watch later and Liked videos** tabs (signed in),
  after Subscriptions. Videos opened from Watch later or Liked videos play in that list
  (Previous / Next work); playlists play from the start. (A You tab in 0.35.0 was removed
  in 0.35.1: its shelves all have their own tabs.)
- **Documentation for developers and AI agents:** [ARCHITECTURE.md](ARCHITECTURE.md) (how
  the code is built), a decision record ([docs/decisions/](docs/decisions/)),
  [AGENTS.md](AGENTS.md), this changelog, and notes in [docs/](docs/): what's been learned
  about YouTube and the hardware, the interface's design choices, and known issues.
- **Issue forms** for bug reports, "YouTube changed something", videos that look wrong in
  VR, headset / controller compatibility, feature proposals, support for another site,
  documentation problems, and questions.
- [SECURITY.md](SECURITY.md): how to report a security problem privately.
- **Pull request automation:** an automatic summary in each pull request (linked issue,
  commit history, changed files, and checks of the project's rules), and checks that every
  script parses and the shared copies and manifest are in order.

### Changed
- The README starts with Getting started, a Controls table and what's in VR.
- The feature backlogs moved to [docs/features/](docs/features/).
- `Separation.md` was replaced by ARCHITECTURE.md and the decision record.

### Fixed
- Watch later showed "Nothing here yet" (0.35.1), then cards without views or age: YouTube
  writes them short there ("7.4K • 4d ago"). (0.35.3)

## 0.34.0

### Changed
- **Renamed to StreamVR.** The VR interface is now a reusable shell with one folder per
  supported site (YouTube today); see [ARCHITECTURE.md](ARCHITECTURE.md) and
  [decision 0001](docs/decisions/0001-shell-provider-site.md).
- Remembered settings (open panel, tabs, cinema screen size and curve) moved to new names;
  your old ones carry over automatically.
- The Skip Helper is now "StreamVR Skip Helper for YouTube" (1.1.0). Reload it together
  with StreamVR.
- The panels' red and dark colours come from the site (YouTube's brand colours), and the
  popup's messages name the site.

## 0.33.0

### Changed
- Internal: a middle layer (the YouTube "provider") between the VR interface and YouTube.
  The controls panel, format detection, ads, live streams and playlists go through it. No
  visible change.

## 0.32.0

### Changed
- Internal: the five chevron panels are built on standard styles (Info, Catalog, Queue,
  Profile, Options). No visible change, except: choosing the Comments sort that's already
  selected no longer jumps to the top, and folding the Description panel no longer
  re-centres Chapters.

## 0.31.0

### Added
- Stick paging: while the laser is on a panel with page arrows (Up Next, Browse, Channel,
  Chapters), the stick's left / right turns the page; its icon changes to ◀▯▶.

### Changed
- Up Next and Description are the same size as Browse.

## 0.30.1

### Added
- Comments: 👍 / 👎 buttons (signed in) and the creator's ❤ on comments they liked.

## 0.30.0

### Added
- Comments tab in the Description panel: Top / Newest, replies, clickable times, more
  comments as you scroll.

## 0.29.0 – 0.29.3

### Added
- Description tab (views · date and the description without its chapter list; timestamps
  seek, links to YouTube videos open them) and Transcript tab (follows the video, click a
  line to seek).
- Scrolling by dragging with the trigger or with the stick (its icon changes to ▲≡▼).
- A loading spinner, also shown over the video while it buffers.
- Clicking the video title opens the Description tab (again to fold it). (0.29.2)
- Long titles scroll like a marquee. (0.29.3)

### Changed
- The Chapters tab only shows on videos with chapters. (0.29.1)

## 0.28.0 – 0.28.1

### Added
- Description panel with a Chapters tab (two columns, the playing chapter marked; click to
  jump). Its chevron is the leftmost. (0.28.1)

## 0.27.0 – 0.27.4

### Added
- Channel panel: a Featured tab when the channel has a featured video.
- Settings: an Audio tab on videos with several audio tracks (e.g. auto-dubbed).
- Unsubscribe from the controls panel (two clicks).
- Playlists and mixes in Up Next, where YouTube places them.

### Changed
- Mix flag orange (0.27.1), Playlist flag emerald green (0.27.2).
- YouTube's brand colours (YouTube Red, Almost Black, Almost White) everywhere. (0.27.3)

### Fixed
- VR180 videos without "180" in the title showed a 2D flag. (0.27.4)

## 0.26.0 – 0.26.3

### Added
- Live streams: a red ● LIVE label in place of the time, grey with "−0:45" when behind
  (click it to go back live); the seek bar covers the rewindable part.
- A red LIVE flag on cards of streams that are live now. (0.26.1)

### Fixed
- After pausing and playing a live stream, the label stayed red. (0.26.1)

### Changed
- 2D / 180° / 360° flags share one snug width. (0.26.3)

## 0.25.0 – 0.25.8

### Added
- Loop and Autoplay switches.
- Channel panel: a Shows tab.

### Changed
- "Format Settings" is now "Settings", with tabs (Playback first). (0.25.1)
- Every card is the height of a two-line title; badges line up with the text. (0.25.6)
- The Browse panel trims its height to its cards. (0.25.7)

### Fixed
- Live / Playlists / Shows tabs showed "Nothing here yet" when signed in. (0.25.2)
- A show's first video played a 1-minute "not available on this device" placeholder. (0.25.3)
- Playlist cards lacked views, age and badges (0.25.4), stopped at 200 videos (0.25.5),
  and long playlists started at the wrong place (0.25.8).
- "Subscribed" showed for every channel. (0.25.7)

## 0.23.0 – 0.24.0

### Added
- Playlists: Previous / Next buttons and "Playlist 3 / 25 · name" on the controls panel.
- Pointing at Previous / Next shows a card of that video. (0.23.1 – 0.23.3)
- Up Next gets a Playlist tab with all of the playlist's videos. (0.24.0)

## 0.22.0 – 0.22.1

### Added
- Browse panel: YouTube's Home feed with its topic chips (incl. "Immersive videos") and,
  signed in, your Subscriptions.

### Fixed
- Signed-in requests now act as the channel identity you browse YouTube as, not the
  account's default one. (0.22.1)

## 0.21.0 – 0.21.1

### Added
- Channel panel: click the channel name to see its videos, shorts, live streams and
  playlists (sortable), and subscribe without leaving VR.

## 0.18 – 0.20

### Added
- Code for YouTube's channel pages, Home page and subscriptions (signed-in requests,
  subscribe / unsubscribe, the notification bell), used by the VR panels from 0.21 on.
- Endless Up Next: the next batch loads as you near the last page. (0.20.1)

## 0.17.0 – 0.17.4

### Added
- A Format Settings panel: curve the cinema screen (on/off, intensity), move it closer or
  farther (Distance slider), each with a Default button.

### Changed
- The cinema screen's corner handles are rounded arcs.
- The panels above the controls tilt toward you on their own. (0.17.4)

## 0.16.0 – 0.16.1

### Changed
- Skip ad moved into a separate, optional extension (the Skip Helper), so the main
  extension needs no extra permissions: only access to youtube.com. (0.16.1)

## 0.15.0 – 0.15.3

### Added
- Ads in VR: shown on the cinema screen with their progress, then the video's own format
  comes back; Skip ad when YouTube allows it.

### Fixed
- The format is checked again after an ad (a VR180 video came back as a 360° cubemap). (0.15.1)
- VR180 detection uses YouTube's own VR180 flag. (0.15.2)
- Skip ad only worked sometimes: the popup covered YouTube's button. (0.15.3)

## 0.14.0 – 0.14.1

### Added
- New button row: Exit, Quality, Speed | −10, Play, +10 | Volume, Format, Recenter.
- Speed and Volume menus; chapter gaps in the seek bar; a preview frame while pointing at
  or scrubbing the seek bar.

### Fixed
- The seek preview showed a dark box. (0.14.1)

## 0.13.0

### Added
- Code that reads everything YouTube offers on a watch page (no visible change).

## 0.10.0 – 0.12

### Added
- First versions: 360° (equirectangular and YouTube's cubemap) and VR180 videos around you,
  regular videos on a cinema screen (resizable, movable, remembered), automatic format
  detection with switching inside VR.
- The laser-pointer controls panel (seek bar with scrubbing, quality and format menus,
  ±10 s, recenter, grab bar, auto-hide), the Up Next panel, and a pause overlay.
- Steam Frame controller models (from Valve's CAD) that light up as you press, with icons
  showing what each button does.
- The "Watch in VR" popup with a Details report (headset and controller diagnostics).
