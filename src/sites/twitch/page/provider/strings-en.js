// The Twitch panels' words in English (the complete table: every other language falls back
// to it). Added to the same languages as the shell's tables (src/core/shared/strings-*.js);
// these keys all start with 'tw.'. To translate: copy this file to strings-<language>.js next
// to it, translate the texts (never the keys), and list it in manifest.json after this one
// (CONTRIBUTING.md, "Translating"). Leaving a key out shows the English text.
//
// {name} is filled in by the code (keep it, move it wherever your language needs it).
// A text written as { one: '...', other: '...' } has plural forms, chosen by {n} with
// your language's rules (use its forms: zero, one, two, few, many, other).
//
// Not here on purpose: what Twitch itself writes (stream titles, categories, its content
// warning and ad texts): it arrives in your Twitch language.
(function (ns) {
  'use strict';

  ns.i18n.add('en', {
    // The panels' names.
    'tw.panel.settings': 'Settings',
    'tw.panel.chat': 'Chat',

    // The Chat panel.
    'tw.chat.replayTab': 'Chat replay',
    'tw.chat.none': 'No chat for this video',
    'tw.chat.error': 'The chat couldn’t load',
    'tw.chat.empty': 'Welcome to the chat!',
    'tw.chat.replayEmpty': 'No messages here yet',
    'tw.chat.newest': 'Jump to newest',
    'tw.chat.newestCount': { one: '{n} new message', other: '{n} new messages' },
    'tw.chat.send': 'Send',
    'tw.chat.sub': 'Subscription',
    'tw.chat.raid': 'Raid',
    'tw.chat.announcement': 'Announcement',
    'tw.chat.milestone': 'Watch streak',
    'tw.chat.highlighted': 'Highlighted message',
    'tw.chat.replyingTo': 'Replying to @{name}: {text}',
    'tw.chat.firstMessage': 'First message in this chat',
    'tw.chat.deleted': 'Message deleted by a moderator',
    'tw.chat.timedOut': 'Message removed: the user was timed out',
    'tw.chat.banned': 'Message removed: the user was banned',
    'tw.chat.cleared': 'The chat was cleared by a moderator',
    'tw.chat.pinnedBy': 'Pinned by {name}',
    'tw.chat.pinned': 'Pinned',
    'tw.chat.raiding': 'Raiding {name}',

    // The controls panel: nothing playing.
    'tw.noVideo': 'Nothing playing',
    'tw.noVideoHint': 'Open a live stream or a video on Twitch',
    'tw.loading': 'Loading…',

    // The controls panel: what's playing (the line under the title).
    'tw.liveFor': 'Live for {time}',
    'tw.followers': { one: '{n} follower', other: '{n} followers' },
    'tw.offline': 'Offline',
    'tw.lastStream': 'Last stream: {title}',
    'tw.raiding': 'Raiding {name} in {time}',
    'tw.displayAd': 'An ad is showing on the page',
    'tw.adPod': '{position} of {count}',             // which ad of a break ("Ad 1 of 2 · 0:30")
    'tw.clipNote': 'Opening the clip…',
    'tw.clipFrom': 'A clip from: {title}',
    'tw.clipEnded': 'End of the clip: Play watches it again',
    'tw.clipNoVideo': 'This clip’s video is gone, so it can’t play in VR',
    'tw.restricted': 'You can’t watch this here: it’s for subscribers only',
    'tw.restrictedOther': 'You can’t watch this here: Twitch restricts it',
    'tw.gate': 'Intended for certain audiences. It may contain: {labels}',
    'tw.gatePlain': 'Intended for certain audiences',

    // The controls panel's buttons on the creator row.
    'tw.follow': 'Follow',
    'tw.following': 'Following',
    'tw.unfollow': 'Unfollow',
    'tw.unfollowName': 'Unfollow {name}?',
    'tw.startWatching': 'Start watching',
    'tw.goHome': 'Go home',
    'tw.watchLatest': 'Watch the latest video',
    'tw.watchClipVideo': 'Play the clip',

    // Quality.
    'tw.auto': 'Auto',
    'tw.autoNow': 'Auto ({quality})',
    'tw.source': '{quality} (Source)',

    // Settings → Playback.
    'tw.settings.playback': 'Playback',
    'tw.settings.lowLatency': 'Low latency',
    'tw.settings.lowLatencyHint': 'Live streams play closer to real time (Twitch’s own setting)',

    // Settings → Appearance → Colors.
    'tw.theme.twitch': 'Twitch',
    'tw.theme.material': 'Material 3',
  });
})(globalThis.__streamxr = globalThis.__streamxr || {});
