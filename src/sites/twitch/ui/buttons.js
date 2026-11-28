// The VR buttons on Twitch's page (isolated world): one in the player's controls (at the
// start of its right-hand group, before Settings) and one in the top bar (at the start of its
// right-hand side, on every page: VR can start without a stream, and you pick one inside VR
// later). Our own buttons in the size of Twitch's icon buttons (button.css), not copies of
// Twitch's (its class names change with every build).
(function (ns) {
  'use strict';

  const PLAYER_CLASS = 'streamxr-tw-btn', TOP_CLASS = 'streamxr-tw-top-btn';

  // A round icon button with the headset icon; onClick(button) runs when it's pressed (the
  // click goes no further, so Twitch's player doesn't also react to it).
  function make(cls, onClick) {
    const btn = document.createElement('button');
    btn.className = cls;
    btn.type = 'button';
    btn.title = ns.i18n.t('popup.button');                 // the interface language (i18n.js)
    btn.setAttribute('aria-label', ns.i18n.t('popup.title'));
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('width', '20'); svg.setAttribute('height', '20');
    svg.innerHTML = ns.gogglesIcon.markup(24);
    btn.appendChild(svg);
    btn.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); onClick(btn); }, true);
    return btn;
  }

  // Add the player's button if the player's controls are there and it's missing. Safe to call
  // repeatedly (main.js does: Twitch rebuilds its controls).
  function ensurePlayer(onClick) {
    const group = document.querySelector('.player-controls__right-control-group');
    if (!group || group.querySelector(`.${PLAYER_CLASS}`)) return;
    group.insertBefore(make(PLAYER_CLASS, onClick), group.firstChild);
  }

  // Add the top bar's button at the start of its right-hand side if it's missing.
  function ensureTop(onClick) {
    if (document.querySelector(`.${TOP_CLASS}`)) return;
    const right = document.querySelector('.top-nav__menu') && document.querySelector('.top-nav__menu').lastElementChild;
    if (!right) return;
    right.insertBefore(make(TOP_CLASS, onClick), right.firstChild);
  }

  ns.twitchButtons = { ensurePlayer, ensureTop, PLAYER_CLASS, TOP_CLASS };
})(globalThis.__streamxr = globalThis.__streamxr || {});
