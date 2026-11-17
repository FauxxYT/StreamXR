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
    'tw.panel.about': 'About',
    'tw.panel.channel': 'Channel',
    'tw.panel.browse': 'Browse',
    'tw.panel.search': 'Search',
    'tw.panel.recs': 'More like this',
    'tw.panel.following': 'Following',
    // A followed channel going live (a floating note above the controls panel).
    'tw.live.isLive': '{name} is live',
    // The cards above a live chat: the poll, the prediction, the hype train, goals.
    'tw.pin.voters': { one: '{n} vote', other: '{n} votes' },
    'tw.pin.predictors': { one: '{n} prediction · {points} points', other: '{n} predictions · {points} points' },
    'tw.pin.ended': 'Ended',
    'tw.pin.locked': 'Locked',
    'tw.pin.result': 'Result',
    'tw.pin.hype': 'Hype Train · Level {level}',
    'tw.pin.hypeNext': '{pct}% to level {level}',
    'tw.pin.goalFollowers': 'Follower goal',
    'tw.pin.goalSubs': 'Sub goal',
    'tw.pin.goal': 'Goal',
    // (a folded card's pill: its name and time left)
    'tw.pin.poll': 'Poll',
    'tw.pin.prediction': 'Prediction',
    'tw.pin.level': 'Level {level}',
    // Channel points (the controls panel's Points button and its menu).
    'tw.points.name': 'Channel Points',
    'tw.points.claim': 'Claim bonus',
    'tw.points.bonusNote': 'Bonus ready: press to claim',
    'tw.points.bonusSub': "{name}'s channel points",
    'tw.points.claimFailed': "Couldn't claim the bonus: try Twitch's chat",
    'tw.points.streak': { one: 'Watch streak: {n} stream', other: 'Watch streak: {n} streams' },
    'tw.points.rewards': 'Rewards',
    'tw.points.minutes': '{watched} / {required} min',
    'tw.points.dropDone': 'Ready on Twitch',

    // Following.
    'tw.following.live': 'Live',
    'tw.following.videos': 'Videos',
    'tw.following.categories': 'Categories',
    'tw.following.channels': 'Channels',
    'tw.following.notifications': 'Notifications',
    'tw.following.count': { one: 'You follow {n} channel', other: 'You follow {n} channels' },
    'tw.following.since': 'Followed {ago}',
    'tw.following.new': 'New',
    'tw.following.empty.live': 'None of the channels you follow are live',
    'tw.following.empty.videos': 'No videos from the channels you follow yet',
    'tw.following.empty.categories': 'None of the categories you follow are live',
    'tw.following.empty.channels': 'You don’t follow any channels yet',
    'tw.following.empty.notifications': 'No notifications',

    // More like this.
    'tw.recs.similar': 'Viewers also watch',
    'tw.recs.moreIn': 'More in {name}',
    'tw.recs.moreFrom': 'More from {name}',
    'tw.recs.nothing': 'Nothing to suggest right now',

    // The Browse panel.
    'tw.browse.categories': 'Categories',
    'tw.browse.live': 'Live Channels',
    'tw.browse.all': 'All',
    'tw.browse.allTags': 'All tags',
    'tw.browse.categoryTab': '{name} · {viewers}',      // (an opened category's tab: "Just Chatting · 1.2M watching")
    'tw.browse.searchTags': 'Tags',                 // (a chip: it opens a search for stream tags)
    'tw.browse.tagPlaceholder': 'Search stream tags',
    'tw.browse.tagFilter': 'Filter',
    // (Twitch's vertical pages: its own names for them)
    'tw.browse.v.gaming': 'Games',
    'tw.browse.v.irl': 'IRL',
    'tw.browse.v.music': 'Music & DJs',
    'tw.browse.v.creative': 'Creative',
    'tw.browse.v.esports': 'Esports',
    'tw.browse.allLanguages': 'All languages',
    'tw.browse.viewers': '{n} viewers',
    'tw.browse.nothing': 'Nothing live here right now',
    'tw.browse.error': 'Couldn’t load this',
    'tw.browse.sort.RELEVANCE': 'Recommended',
    'tw.browse.sort.VIEWER_COUNT': 'Viewers (high to low)',
    'tw.browse.sort.VIEWER_COUNT_ASC': 'Viewers (low to high)',
    'tw.browse.sort.RECENT': 'Recently started',

    // Search.
    'tw.search.placeholder': 'Search Twitch',
    'tw.search.button': 'Search',
    'tw.search.hint': 'Search for channels, categories and videos',
    'tw.search.searching': 'Searching…',
    'tw.search.failed': 'The search didn’t work',
    'tw.search.noResults': 'Nothing found for “{query}”',
    'tw.search.resultsFor': 'Results for “{query}”',
    'tw.search.channels': 'Channels ({n})',
    'tw.search.categories': 'Categories ({n})',
    'tw.search.videos': 'Videos ({n})',

    // The About panel.
    'tw.about.stream': 'Stream',
    'tw.about.video': 'Video',
    'tw.about.chapters': 'Chapters',
    'tw.about.channel': 'Channel',
    'tw.about.nothing': 'Nothing playing',
    'tw.about.noInfo': 'Nothing to show',
    'tw.about.category': 'Category: {name}',
    'tw.about.tags': 'Tags: {tags}',
    'tw.about.labels': 'Content: {labels}',
    'tw.about.started': 'Started {date}',
    'tw.about.extensions': "Extensions (on Twitch's page only, not in VR): {names}",
    'tw.about.lastStream': 'Last stream:',
    'tw.about.streamedOn': 'Streamed {date}',
    'tw.about.pastBroadcast': 'Past broadcast',
    'tw.about.highlight': 'Highlight',
    'tw.about.upload': 'Upload',
    'tw.about.premiere': 'Past premiere',
    'tw.about.team': 'Team: {name}',
    'tw.about.goals': 'Goals',
    'tw.about.goal': '{text}: {current} / {target}',
    'tw.about.schedule': 'Coming up',
    'tw.about.socials': 'Links',
    'tw.about.together': 'Streaming together',
    'tw.about.aboutHeading': 'About {name}',
    // (a channel panel whose title is only in its picture: named by its link)
    'tw.about.donate': 'Donate ({site})',
    'tw.about.shop': 'Shop ({site})',
    'tw.about.subscribe': 'Subscribe',

    // The Channel panel.
    'tw.channel.home': 'Home',
    'tw.channel.videos': 'Videos',
    'tw.channel.clips': 'Clips',
    'tw.channel.schedule': 'Schedule',
    'tw.channel.about': 'About',
    'tw.channel.pill.ARCHIVE': 'Past broadcasts',
    'tw.channel.pill.HIGHLIGHT': 'Highlights',
    'tw.channel.pill.UPLOAD': 'Uploads',
    'tw.channel.pill.LAST_DAY': '24 hours',
    'tw.channel.pill.LAST_WEEK': '7 days',
    'tw.channel.pill.LAST_MONTH': '30 days',
    'tw.channel.pill.ALL_TIME': 'All time',
    'tw.channel.live': 'LIVE',
    'tw.channel.liveNow': 'Live now',
    'tw.channel.latest': 'Latest video',
    'tw.channel.clippedBy': 'Clipped by {name}',
    'tw.channel.notFound': 'This channel doesn’t exist',
    'tw.channel.error': 'Couldn’t load this',
    'tw.channel.nothing': 'Nothing here yet',
    'tw.channel.noVideos': 'No videos yet',
    'tw.channel.noClips': 'No clips here',
    'tw.channel.noSchedule': 'No streams scheduled',
    'tw.channel.noAbout': 'No description',
    'tw.channel.followersLabel': 'Followers',
    'tw.channel.team': 'Team',
    'tw.channel.status': 'Status',
    'tw.channel.partner': 'Twitch Partner',
    'tw.channel.affiliate': 'Twitch Affiliate',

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
    'tw.chat.leaveRaid': 'Leave Raid',
    'tw.chat.placeholder': 'Send a message',
    // The chat's rules (shown instead of the field when they keep you from chatting; else as the
    // field's placeholder).
    'tw.chat.followersOnly': 'Followers-only chat: follow the channel to chat (Follow is under the video)',
    'tw.chat.followersOnlyMin': { one: 'Followers-only chat: follow the channel (Follow is under the video), then you can chat after {n} minute',
      other: 'Followers-only chat: follow the channel (Follow is under the video), then you can chat after {n} minutes' },
    'tw.chat.followersWait': 'Followers-only chat: you can chat in {time}',
    'tw.chat.followersOnlyHint': 'Followers-only chat',
    'tw.chat.subsOnly': 'Subscribers-only chat: subscribe to the channel on Twitch to chat',
    'tw.chat.emoteOnly': 'Emote-only chat',
    'tw.chat.slow': 'Slow mode: one message every {n} seconds',
    'tw.chat.slowWait': 'Slow mode: you can send again in {time}',
    'tw.chat.signIn': 'Sign in to Twitch in this browser to chat',
    'tw.chat.reply': 'Reply',
    'tw.chat.replyingToField': 'Replying to @{name}',
    'tw.chat.notSent': 'Not sent',
    'tw.chat.noSlashCommands': 'Not in VR',               // a "/" command other than /me (field corner: keep it short)
    'tw.chat.cmdNote': 'Commands seen on this channel',
    'tw.chat.noCommands': 'No commands seen yet: they show up as chat uses them',
    'tw.chat.cmdTitle': 'In the stream title',
    'tw.chat.cmdBot': 'Answered by {name}',
    'tw.chat.cmdUsed': { one: 'Used once in chat', other: 'Used {n} times in chat' },
    'tw.chat.cmdAbout': 'In the About panels',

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
    'tw.settings.chat': 'Chat',
    'tw.settings.filter': 'Hide filtered messages',
    'tw.settings.filterHint': 'Twitch’s chat filters, in every channel',
    'tw.settings.filter.I': 'Discrimination',
    'tw.settings.filter.S': 'Sexually explicit language',
    'tw.settings.filter.A': 'Hostility',
    'tw.settings.filter.P': 'Profanity',
    'tw.settings.replies': 'Replies in chat',
    'tw.settings.replies.expanded': 'Expanded',
    'tw.settings.replies.minimum': 'Minimum',
    'tw.settings.replies.expandedHint': 'Always show what a reply answers',
    'tw.settings.replies.minimumHint': 'Only for replies to you and yours',
    'tw.settings.size': 'Text size',
    'tw.settings.size.small': 'Small',
    'tw.settings.size.default': 'Default',
    'tw.settings.size.bigger': 'Bigger',
    'tw.settings.size.biggest': 'Biggest',
    'tw.settings.timestamps': 'Timestamps',
    'tw.settings.readable': 'Readable name colors',
    'tw.settings.readableHint': 'Lighten names too dark to read',
    'tw.settings.leaderboard': 'Top supporters line',
    'tw.settings.leaderboardHint': 'The top gift givers and cheerers above the chat',
    'tw.settings.gifs': 'GIFs in chat',
    'tw.settings.lowLatencyHint': 'Live streams play closer to real time (Twitch’s own setting)',

    // Settings → Appearance → Colors.
    'tw.theme.twitch': 'Twitch',
    'tw.theme.material': 'Material 3',
  });
})(globalThis.__streamxr = globalThis.__streamxr || {});
