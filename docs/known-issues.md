# Known issues and open questions

Things that are known not to work, haven't been verified, or were tried and dropped.
Planned features are in the [features/](features/) folder; limits of the approach (DRM, WebXR
permissions, Firefox) are in [ARCHITECTURE.md](../ARCHITECTURE.md#known-limits).

## Not verified yet

- **Twitch animated emotes on the Steam Frame itself** (1.0.59): they work in PCVR (desktop
  Chrome, 2026-11-16). Still to check in the Frame's own Chromium: that its ImageDecoder plays
  them, and that a busy chat at 30 fps stays smooth.
- **Twitch (development only): still to see in the headset** (steps 2-3 work otherwise,
  2026-11-10). These need something to happen on a stream, so they wait for it:
  - Chat: a **raid** by the channel you watch (the raid card, its countdown, and **Leave
    Raid**, whose Twitch button markup is unconfirmed: `twitchPage.leaveRaid`); the info line's
    "Raiding … in 0:42".
  - Chat: a moderator **deleting a message**, a **timeout or ban**, a **cleared chat**.
  - Chat: messages from a **blocked user** left out.
  - Chat rules: **subscribers-only** (the note instead of the field), **emote-only** (the
    line over the field), being a **moderator or VIP** (not held by the rules).
  - A stream or VOD for **subscribers only** (the restriction screen).
  - A **Stream Display Ad** ("An ad is showing on the page" in the info line).
  - The **"<channel> is live" note** (1.0.30; a floating note since 1.0.41): needs a followed channel to go live while you're
    in VR (the note above the controls panel, also with the panels hidden; pressing it opens the stream). Deferred by the maintainer,
    2026-11-10: no one was expected to go live soon.
  - **Channel points** still rising during a long VR session (the Points button's label, 1.0.31,
    read every minute).
  - The cards above the chat (1.0.32) need a channel running a **poll** (none was seen in the
    audit, nor its live messages), a **prediction** or a **hype train**: busy channels often
    have a prediction; goals are common.
  - **Redeeming a reward** from the Points menu (1.0.50): needs a channel with a reward that's on,
    asks for no text and costs no more than your points there; the maintainer has too few points
    so far (2026-11-16). The rest is checked: greyed rewards say why (1.0.51), Bits rewards are
    never offered (1.0.52).
  - The Points menu's **drops** rows: need a stream in a game with a drop campaign you're
    progressing (1.0.31). Deferred by the maintainer, 2026-11-10: to test later.
  Tick them in `docs/features/twitch-chat.md` (or move them out of here) as they're seen.

- **No headset found on some PCs (reported after v0.101.7, three users)**: two saw
  `headsetFound: false` with SteamVR running before the browser (Chrome, Edge, Vivaldi;
  Windows 11), one had the headset found but "Couldn't start VR" with an InvalidStateError.
  Suspected: SteamVR not the active OpenXR runtime (`docs/hardware.md`), a browser left
  running in the background, or a two-GPU laptop. The README's Quick troubleshooting covers
  them; 0.101.8's Details adds the clues to tell them apart, and 0.101.9's Quick
  troubleshooting in the popup names the likely one (both in v0.101.16). Waiting on the
  reporters' Copy details from v0.101.16 to confirm the cause; move this out once known.
  - **One report followed through with [u/Timtronic125](https://www.reddit.com/user/Timtronic125) on Reddit (2026-10-28), solved
    2026-10-29 by reinstalling SteamVR**
    (the fresh install asked to become the default OpenXR runtime, though the old one's
    settings had said it already was: a broken registration; `docs/hardware.md`). Steam Frame, SteamVR 2.18.4
    showing it connected and ready, SteamVR the current OpenXR runtime, 0 OpenXR API layers,
    no `XR_RUNTIME_JSON`; Chrome 156, one desktop graphics card (Direct3D 11), XR flags at Default;
    Vive software once installed, since removed. Copy details: WebXR native and allowed,
    `headsetFound: false` with no error, no device change. **The WebXR samples'
    Enter VR was greyed out too**, so Chrome saw no headset on any page: not StreamXR. Chrome
    never asked for VR permission because no page could request a session (the popup greys
    out Enter VR when no headset is found). The fix (reinstalling SteamVR) came after
    the other checks above had all looked right. Another
    user on the same thread got it working in Brave after Chrome failed. Next time, before the
    registry: `chrome://webxr-internals` (enable its flag in chrome://flags) shows whether
    Chrome found an OpenXR runtime and why a session failed. Since 0.101.54 Quick troubleshooting
    and the README point users to the WebXR samples test first, and since 0.101.55 to
    reinstalling SteamVR when it says it's already the runtime.

- **Live chat typing (0.81.0)**: sending a message was checked from the console (text only);
  in the headset, check typing, Send / Enter, a channel emoji in a message (sent by its id, as
  YouTube's client does), and a chat you can't type in (YouTube's reason should show instead
  of the field: that shape wasn't seen yet).
- **Live chat (0.79.0)**: written from probes of real chats (text messages, the welcome notice,
  emojis, banners) and, for what didn't show up during the probes, from the shapes YouTube
  is known to send: **Super Chats, Super Stickers, memberships and gifted memberships, the
  owner / moderator / member badges, deletions, pinned messages** (`youtube-chat.js`). Check
  them on a busy stream. (The README's "How you can help" asks users to report them.)
- **Chat replays (0.87.0)**: work in the headset (plays along, pauses, seeks). Untried: an ad
  during a replay (its time could count as a seek and reload the chat). With YouTube's chat
  hidden the replay is still found (probe 11); if its chat frame were ever missing, there's no
  pop-out replay page to fall back on (HTTP 400), so it would end in "Couldn't load the chat".

## Known quirks

- **Twitch: Low latency switched in VR doesn't always show in Twitch's own menu** (the
  maintainer, 2026-11-10, 1.0.12: "it works, mark it as a known issue"). The setting itself
  takes effect, but Twitch's player menu (Settings → Advanced) may keep showing the old value
  until the page is reloaded. VR presses Twitch's own switch (`twitchPage.setLowLatency`);
  when that doesn't reach the menu (e.g. the page held back while in VR), it saves Twitch's
  stored setting (`lowLatencyModeEnabled`), which the menu reads on the next load. Ideas if it
  matters later: check in the headset whether the menu press runs at all while VR is up.
- **Captions on 180°/360° need improvement** (the maintainer, 0.77.1: "good enough for now"): they
  sit 22° below the horizon and glide after your view once you look 25° aside
  (`captions-overlay.js` `headAnchor`, `SETTINGS`). Ideas to try: a placement setting (height,
  distance, size), following on a slower curve or only after a pause, pinning them to the
  video's front like the pause symbol, a fade while they move.
- **No controller vibration** (0.73.1): Chrome gives the Steam Frame's controllers no
  vibration API (docs/hardware.md), so the Vibration switch is greyed out with a note.
- **Glass popups blur only the video** (seen by the maintainer in 0.67.2): the glass reads the
  video's own picture (the renderer's `backdrop()`, `panel-pass.js`), so a floating menu,
  the dialog or the search suggestions show the blurred video even where they stand in
  front of the controls panel or a side panel, not the buttons and panels behind them.
  Possible fix, put off by the maintainer: while a popup or dialog is open, copy the finished
  view (each eye, after everything else is drawn) into a texture with mipmaps and let the
  popup's glass blur that instead (`blitFramebuffer` from the layer's framebuffer, which
  may be multisampled; check the browser allows it). Costs a full-view copy and blur each
  frame, only while a popup is open.

- A channel's **Featured** tab is missing for channels you subscribe to unless the creator
  set a "featured video for returning subscribers". That's YouTube's behaviour.
- The Channel header's subscribed state can be wrong for a channel whose Home tab features
  other channels; it's only used when the watch page doesn't say.
- Text matching assumes **English** YouTube: some readers recognise YouTube's own words
  (the "All" chip, "Joined", an ad's "1 of 2", the Jump ahead pill). This is about what YouTube writes;
  StreamXR's own words follow the interface language (Settings → Language).

## Tried and dropped

- **A sphere distance for 180° / 360°** (like the cinema screen's Distance slider): spheres
  are drawn "at infinity" (rotation only), and in 180° it glitched instead of moving.
- **Detecting VR180 by the frame's shape**: VR180 streams are often 16:9 below 2160p; the
  player's VR180 flag is used instead.
- **Clicking YouTube's Skip ad button from a script**: YouTube ignores anything but a real
  click, hence the separate Skip Helper extension.
