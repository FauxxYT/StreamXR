// Isolated-world entry point on Twitch: keeps the VR buttons on the page (in the player's
// controls and in the top bar) and closes the popup when the page moves or you click
// elsewhere. Loaded last.
(function (ns) {
  'use strict';

  const { panel, twitchButtons: B } = ns;
  const ensureButtons = () => {
    // the popup over the player's button (inside Twitch's player, its own layers cover it)
    B.ensurePlayer(btn => panel.open(btn, { fixed: true, above: true }));
    B.ensureTop(btn => panel.open(btn, { fixed: true }));             // the popup under the top bar's button
  };

  // Another page inside Twitch's app (it changes pages without reloading): close the popup
  // (it described the old stream) and make sure the buttons are back.
  let href = location.href;
  const moved = () => { if (location.href !== href) { href = location.href; panel.close(); } ensureButtons(); };
  window.addEventListener('popstate', moved);
  // A click anywhere else closes the popup (clicks on a VR button toggle it instead).
  document.addEventListener('click', e => {
    if (panel.isOpen() && !e.target.closest(`.${B.PLAYER_CLASS}, .${B.TOP_CLASS}`)) panel.close();
  });
  setInterval(moved, 1500);                // Twitch rebuilds its controls and changes pages; keep checking
  ensureButtons();
})(globalThis.__streamxr = globalThis.__streamxr || {});
