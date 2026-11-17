// The YouTube panels' words in English (the complete table: every other language falls
// back to it). Added to the same languages as the shell's tables (src/core/shared/
// strings-*.js); these keys all start with 'yt.'. To translate: copy this file to
// strings-<language>.js next to it, translate the texts (never the keys), and list it in
// manifest.json after this one (CONTRIBUTING.md, "Translating"). Leaving a key out shows
// the English text.
//
// {name} is filled in by the code (keep it, move it wherever your language needs it).
// A text written as { one: '...', other: '...' } has plural forms, chosen by {n} with
// your language's rules (use its forms: zero, one, two, few, many, other).
//
// Not here on purpose: what YouTube itself writes (titles, "1.2M views", "3 days ago",
// its filter chips): it arrives in your YouTube language.
(function (ns) {
  'use strict';

  ns.i18n.add('en', {
    // The chevron panels' names.
    'yt.panel.desc': 'Description',
    'yt.panel.channel': 'Channel',
    'yt.panel.comments': 'Comments',
    'yt.panel.search': 'Search',
    'yt.panel.browse': 'Explore',
    'yt.panel.you': 'You',
    'yt.panel.recs': 'Up Next',
    'yt.panel.chat': 'Live chat',
    'yt.panel.settings': 'Settings',

    // Shared by several panels.
    'yt.loading': 'Loading…',
    'yt.searching': 'Searching…',
    'yt.nothingYet': 'Nothing here yet.',
    'yt.comingSoon': 'Coming Soon',
    'yt.noVideo': 'No video playing',
    'yt.noVideoHint': 'Pick one from Explore, You or Search',
    'yt.cc.off': 'Off',
    'yt.save': 'Save',
    'yt.cards': 'Cards',
    'yt.cards.teaser': 'Info card',
    'yt.cards.link': 'A link: opens on desktop',
    'yt.autoplay.on': 'On',
    'yt.autoplay.off': 'Off',
    'yt.autoplay.upNext': 'Up next',
    'yt.autoplay.upNextIn': 'Up next in {n}',
    'yt.save.signIn': 'Sign in on YouTube to save videos',
    'yt.save.none': 'No playlists yet',
    'yt.save.busy': 'Updating…',
    'yt.save.failed': 'Couldn’t save ({error})',
    'yt.noResults': 'No results for “{query}”.',
    'yt.search': 'Search',

    // Video cards' flags and corner.
    'yt.card.nowPlaying': 'Now playing',
    'yt.card.mix': 'Mix',
    'yt.card.playlist': 'Playlist',
    'yt.card.podcast': 'Podcast',
    'yt.card.membersOnly': 'Members only',
    'yt.membersOnlyVideo': 'Members only: join this channel on desktop to watch it.',
    'yt.members.title': 'Members only: {name}',
    'yt.members.seePerks': 'See perks',
    'yt.members.ok': 'OK',
    'yt.channel.membership': 'Membership',
    'yt.channel.joinOnDesktop': 'Join on desktop',
    'yt.channel.noMembership': 'Couldn’t read this channel’s memberships.',
    'yt.channel.membershipOnDesktop': 'This channel’s membership is on YouTube on desktop for now.',
    'yt.channel.perks': 'Perks',
    'yt.channel.memberVideos': 'Videos',
    'yt.channel.memberPosts': 'Posts',
    'yt.card.short': 'Short',
    'yt.card.live': 'LIVE',
    'yt.card.videos': { one: '{n} video', other: '{n} videos' },
    'yt.card.episodes': { one: '{n} episode', other: '{n} episodes' },

    // The controls panel: Subscribe button, playlist position.
    'yt.subscribe': 'Subscribe',
    'yt.subscribed': 'Subscribed ✓',
    'yt.unsubscribe': 'Unsubscribe',
    'yt.unsubscribeFrom': 'Unsubscribe from {name}?',
    'yt.playlistPosition': 'Playlist {index} / {count}',
    'yt.subscribers': { one: '{n} subscriber', other: '{n} subscribers' },
    'yt.auto': 'Auto',

    // Up Next.
    'yt.recs.title': 'Up next',
    'yt.recs.empty': 'No suggestions on this page yet.',
    'yt.recs.recommended': 'Recommended',
    'yt.recs.endScreen': 'End screen',
    'yt.recs.playlist': 'Playlist · {index} / {count}',
    'yt.recs.queue': 'Queue · {index} / {count}',
    'yt.recs.shorts': 'Shorts',                     // the next Shorts of the Shorts feed, while one of them plays
    'yt.queue.clear': 'Clear',
    'yt.queue.clearTitle': 'Clear the queue?',
    'yt.queue.clearText': 'Its videos leave the queue; the video playing now keeps playing.',
    'yt.queue.newPlaylist': 'New playlist…',
    'yt.queue.newTitle': 'New playlist from the queue',
    'yt.queue.namePlaceholder': 'Playlist name',
    'yt.queue.create': 'Create',
    'yt.queue.created': 'Saved to a new private playlist',

    // Search.
    'yt.search.placeholder': 'Search YouTube',
    'yt.search.hint': 'Click the search box and type what to look for.',
    'yt.search.failed': 'Couldn’t search ({error}).',
    'yt.search.resultsFor': 'Results for “{query}”',
    'yt.search.results': 'Results',
    'yt.playlist.playAll': 'Play all',
    'yt.playlist.shuffle': 'Shuffle',
    'yt.playlist.save': 'Save',
    'yt.playlist.saved': 'Saved',
    'yt.playlist.failed': 'Couldn’t load this playlist ({error}).',
    'yt.shuffle.next': 'A random video from this playlist',
    'yt.shuffle.nextLine': 'Shuffle is on',

    // Browse.
    'yt.browse.home': 'Home',
    'yt.browse.shorts': 'Shorts',
    'yt.browse.music': 'Music',
    'yt.browse.movies': 'Movies & TV',
    'yt.browse.moviesBlocked': 'YouTube’s movies and shows are copy-protected, so they can’t play in VR yet. Watch them on the desktop.',
    'yt.browse.hype': 'Hype',
    'yt.browse.live': 'Live',
    'yt.browse.gaming': 'Gaming',
    'yt.browse.news': 'News',
    'yt.browse.learning': 'Learning',
    'yt.browse.courses': 'Courses',
    'yt.browse.podcasts': 'Podcasts',
    'yt.browse.memberships': 'Memberships',
    'yt.browse.mychannel': 'Your channel',
    'yt.browse.mychannelMissing': 'Couldn’t find your channel. Are you signed in on YouTube?',
    'yt.browse.subs': 'Subscriptions',
    'yt.browse.subsNote': 'New videos from the channels you subscribe to',
    'yt.browse.all': 'All',
    'yt.browse.channels': 'Channels',
    'yt.browse.channelsNote': 'The channels you subscribe to, A to Z. Pick one to open it.',
    'yt.bell.title': 'Notifications',
    'yt.bell.line': 'Notifications: {name}',
    'yt.jumpAhead': 'Jump ahead',
    'yt.browse.history': 'History',
    'yt.browse.historyNote': 'Videos you’ve watched, newest first',
    'yt.browse.playlists': 'Playlists',
    'yt.browse.playlistsNote': 'Your playlists and the ones you saved',
    'yt.browse.later': 'Watch later',
    'yt.browse.laterNote': 'Videos you saved to watch later',
    'yt.browse.liked': 'Liked videos',
    'yt.browse.likedNote': 'Videos you liked',
    'yt.browse.failed': 'Couldn’t load this feed ({error}).',

    // Description panel.
    'yt.desc.description': 'Description',
    'yt.desc.chapters': 'Chapters',
    'yt.desc.transcript': 'Transcript',
    'yt.desc.comments': 'Comments',
    'yt.desc.commentsCount': 'Comments · {n}',
    'yt.desc.noChapters': 'This video has no chapters.',
    'yt.desc.chapterNow': '{time} · Now playing',
    'yt.desc.loadingTranscript': 'Loading transcript…',
    'yt.desc.noTranscript': 'No transcript for this video.',
    'yt.desc.noDescription': 'No description.',

    // Comments (under a video and under a channel post).
    'yt.comments.top': 'Top',
    'yt.comments.newest': 'Newest',
    'yt.comments.hide': 'Hide replies',
    'yt.comments.more': 'Show more replies',
    'yt.comments.empty': 'No comments yet.',
    'yt.comments.pinned': 'Pinned',
    'yt.comments.replies': { one: '{n} reply', other: '{n} replies' },
    'yt.comments.count': { one: '{n} comment', other: '{n} comments' },
    'yt.comments.failed': 'Couldn’t load comments ({error}).',
    'yt.comments.off': 'Comments are turned off for this video.',
    // Writing a comment (the field at the bottom of the Comments panel).
    'yt.comments.placeholder': 'Add a comment…',     // (YouTube's own placeholder is used when it sends one)
    'yt.comments.post': 'Comment',                    // the field's button
    'yt.comments.postFailed': 'Couldn’t post',
    'yt.comments.you': 'You',                         // your new comment's author, if YouTube's answer couldn't be read
    'yt.comments.justNow': 'just now',
    'yt.comments.reply': 'Reply',                     // a comment's Reply button, and the field's button while replying
    'yt.comments.replyingTo': 'Replying to {name}',   // over the field ({name}: "@somebody")
    'yt.comments.replyPlaceholder': 'Add a reply…',
    // Your own comments' "⋮" menu (YouTube's own delete question is used when it sends one).
    'yt.comments.edit': 'Edit',
    'yt.comments.delete': 'Delete',
    'yt.comments.editing': 'Editing your comment',   // over the field while editing
    'yt.comments.save': 'Save',                       // the field's button while editing
    'yt.comments.saveFailed': 'Couldn’t save',
    'yt.comments.deleteTitle': 'Delete comment',
    'yt.comments.deleteText': 'Delete your comment permanently?',

    // Live chat panel.
    'yt.chat.none': 'This video has no live chat.',
    'yt.chat.empty': 'No messages yet.',
    'yt.chat.ended': 'The chat has ended.',
    'yt.chat.error': 'Couldn’t load the chat.',
    'yt.chat.newest': 'Jump to newest',
    'yt.chat.newestCount': { one: '{n} new message', other: '{n} new messages' },
    'yt.chat.newMember': 'New member',
    'yt.chat.placeholder': 'Chat…',
    'yt.chat.send': 'Send',
    'yt.chat.sendFailed': 'Not sent',
    'yt.chat.support': 'Support on desktop',
    'yt.chat.supportTitle': 'Support on desktop',
    'yt.chat.supportText': 'Paying happens in YouTube’s own window: take off your headset and use the $ button under the chat.',
    'yt.chat.supportTextWith': '{offers}: in YouTube’s own window. Take off your headset and use the $ button under the chat.',
    'yt.chat.supportOk': 'Got it',
    'yt.chat.topFans': 'Top fans',
    'yt.chat.poll': 'Poll',                         // (a folded live poll's pill)
    'yt.chat.voteFailed': "YouTube didn't take the vote",
    'yt.chat.you': 'You',
    'yt.chat.fansEmpty': 'No top fans yet.',
    'yt.chat.fansError': 'Couldn’t load the top fans.',

    // Channel panel.
    'yt.channel.videos': 'Videos',
    'yt.channel.shorts': 'Shorts',
    'yt.channel.live': 'Live',
    'yt.channel.playlists': 'Playlists',
    'yt.channel.podcasts': 'Podcasts',
    'yt.channel.shows': 'Shows',
    'yt.channel.posts': 'Posts',
    'yt.channel.store': 'Store',
    'yt.channel.about': 'About',
    'yt.channel.featured': 'Featured',
    'yt.channel.featuredVideo': 'Featured video',
    'yt.channel.latest': 'Latest',
    'yt.channel.popular': 'Popular',
    'yt.channel.oldest': 'Oldest',
    'yt.channel.newest': 'Newest',
    'yt.channel.lastAdded': 'Last added',
    'yt.channel.loading': 'Loading channel…',
    'yt.channel.noAbout': 'This channel has no About page.',
    'yt.channel.joined': 'Joined',
    'yt.channel.country': 'Country',
    'yt.channel.views': 'Views',
    'yt.channel.videoCount': 'Videos',
    'yt.channel.subscribers': 'Subscribers',
    'yt.channel.link': 'Channel',
    'yt.channel.otherLink': 'Link',
    'yt.channel.noPosts': 'No posts yet.',
    'yt.channel.searchIn': 'Search {name}',
    'yt.channel.thisChannel': 'this channel',
    'yt.channel.searchHint': 'Type what to look for in this channel, then Search.',
    'yt.channel.failed': 'Couldn’t load this channel ({error}).',
    'yt.channel.tabFailed': 'Couldn’t load this tab ({error}).',
    'yt.channel.aboutFailed': 'Couldn’t load the About page ({error}).',

    // Settings panel: YouTube's own tabs (the shared panel's: the 'settings.*' words, StreamXR's).
    'yt.settings.playback': 'Playback',
    'yt.settings.audio': 'Audio',
    'yt.theme.material': 'Material 3',
    'yt.theme.youtube': 'YouTube',
    'yt.settings.loop': 'Loop',
    'yt.settings.loopHint': 'Replays this video',
    'yt.settings.autoplay': 'Autoplay',
    'yt.settings.autoplayHint': 'Plays the next video',
    'yt.settings.autoDubbed': 'auto-dubbed',
    'yt.settings.original': 'original',
  });
})(globalThis.__streamxr = globalThis.__streamxr || {});
