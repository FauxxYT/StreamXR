// One immersive VR session: sets up WebXR and WebGL, then each frame reads the controllers,
// uploads new video frames, and draws the video (sphere or cinema screen) followed by the
// pause overlay, captions, VR panel, controllers and lasers. Site-agnostic: everything about the site
// comes from its provider (e.g. sites/youtube/page/provider/provider.js; the interface is described
// there), handed in by main.js; the frames come through a media source (media-source.js).
(function (ns) {
  'use strict';

  const { math3d: M } = ns;

  let active = null;                        // { session } while a session is running (one at a time)

  // The picture the screen shows while no video plays: the site's logo (provider.logo():
  // Promise of an image or canvas; optional) centred on a dark 16:9 frame (the panels'
  // darkest surface colour). Returns a Promise of the canvas (just the frame without a logo).
  async function placeholderCanvas(provider) {
    const W = 1920, H = 1080, cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    g.fillStyle = (ns.vrTokens && ns.vrTokens.m3.surfaceContainerLowest) || '#0f0f0f';
    g.fillRect(0, 0, W, H);
    const logo = provider.logo ? await Promise.resolve(provider.logo()).catch(() => null) : null;
    const lw = logo && (logo.naturalWidth || logo.width), lh = logo && (logo.naturalHeight || logo.height);
    if (lw && lh) {
      const k = Math.min(W * 0.42 / lw, H * 0.3 / lh), w = lw * k, h = lh * k;
      g.drawImage(logo, (W - w) / 2, (H - h) / 2, w, h);
    }
    // (which logo it shows, to tell a later look apart: its image's address, '' with none)
    cv.logoKey = lw && lh ? String(logo.src || (logo.toDataURL ? logo.toDataURL() : '1')) : '';
    return cv;
  }

  // A poster for the screen: the first of `urls` that loads (with CORS, so it can go to WebGL),
  // drawn whole on a dark 16:9 frame (as the placeholder). Returns a Promise of the canvas, or
  // of null if none loads.
  async function posterCanvas(urls) {
    const load = url => new Promise(res => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => res(img.naturalWidth > 120 ? img : null);   // (YouTube answers a missing size with a tiny grey image)
      img.onerror = () => res(null);
      img.src = url;
    });
    for (const url of urls) {
      const img = await load(url);
      if (!img) continue;
      const W = 1920, H = 1080, cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      const g = cv.getContext('2d');
      g.fillStyle = (ns.vrTokens && ns.vrTokens.m3.surfaceContainerLowest) || '#0f0f0f';
      g.fillRect(0, 0, W, H);
      const k = Math.min(W / img.naturalWidth, H / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
      g.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
      return cv;
    }
    return null;
  }

  // Start VR showing the provider's video in `fmt`. Resolves once the headset has asked for
  // its first frame (VR is really up), rejects if it can't start. listener(state) gets
  // { state: 'format', fmt } when the format is changed from inside VR,
  // { state: 'ended' } or { state: 'error', message } later on. Must be called from a user gesture.
  // opts.passthrough: the popup's "See your room" checkbox, which it has also remembered
  // ('passthrough'): the Passthrough switch's starting state (appearance-options.js reads it).
  // Passthrough needs a browser that offers a see-through session ('immersive-ar'): the Steam
  // Frame's own browser does; desktop Chrome with SteamVR doesn't (docs/hardware.md).
  //
  // A session the browser or headset closes before its first frame (the Steam Frame's own
  // browser does this to every Enter VR after the page's first VR session, 0.4 s in) is
  // asked for again after short waits (RETRY_WAITS), while the click still counts
  // (navigator.userActivation: about 5 s). Asking at once doesn't work there: the closed
  // session is still shutting down, so the browser answers NotSupportedError, as when
  // another tab is in VR. If every try fails, it rejects with the first "VR closed right
  // away, click Enter VR again" error.
  const RETRY_WAITS = [300, 500, 700, 900, 1100];          // ms before each new try (3.5 s in all)
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function start(provider, fmt, listener, opts = {}) {
    let closed;
    try { return await startOnce(provider, fmt, listener, opts); }
    catch (err) {
      if (!(err && err.streamxrEndedAtOnce)) throw err;
      closed = err;
    }
    for (const ms of RETRY_WAITS) {
      await wait(ms);
      if (navigator.userActivation && !navigator.userActivation.isActive) break;   // the click no longer counts
      console.warn(`[streamxr] VR closed before its first frame, asking again after ${ms} ms`);
      try { return await startOnce(provider, fmt, listener, opts); }
      catch (err) {
        // Still shutting down (NotSupportedError) or closed at once again: wait and try again.
        if (!(err && (err.streamxrEndedAtOnce || err.name === 'NotSupportedError'))) throw err;
      }
    }
    throw closed;
  }

  async function startOnce(provider, fmt, listener, opts) {
    if (active) return;
    ns.i18n.refresh();                                   // the language may have been changed in the popup

    // The video to show (media-source.js). With none on the page yet (VR started from the
    // site's home page...), the cinema screen shows a placeholder until you pick one in VR.
    const source = ns.mediaSource.fromProvider(provider);
    if (!source.element()) fmt = ns.formats.DEFAULT;
    let session;
    try {
      // Wherever the browser offers a see-through session, StreamXR always asks for one: the
      // Passthrough switch (Settings → Appearance) then shows or hides the room at any time
      // (hidden, the frame is drawn opaque, so it looks just like VR). If it's refused, a
      // normal VR session instead. Whether it's offered comes from the popup's last check
      // (diagnostics.js arOffered), not asked here: an await before requestSession can use up
      // the click, and VR then needs a second one. (Before any check: the popup's wish.)
      // Optional features: 'local-floor', and 'layers' (WebXR layers, not used yet: asked for so
      // Copy details can say whether this browser grants them, for sharper panel text later;
      // the session still draws through its baseLayer either way).
      const FEATURES = ['local-floor', 'layers'];
      const known = ns.diagnostics && ns.diagnostics.arOffered ? ns.diagnostics.arOffered() : null;
      const ar = known != null ? known : !!opts.passthrough;
      if (ar) {
        try { session = await navigator.xr.requestSession('immersive-ar', { optionalFeatures: FEATURES }); }
        catch (err) { console.warn('[streamxr] see-through session refused, starting VR:', err); }
      }
      if (!session) session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: FEATURES });
    } catch (err) {
      source.stop();
      try { err.streamxrStep = 'requestSession'; } catch (_) { /* a frozen error */ }   // (for Details: where it failed)
      throw err;
    }
    // See-through (passthrough): where nothing is drawn, the room shows instead of black.
    const seeThrough = !!session.environmentBlendMode && session.environmentBlendMode !== 'opaque';
    active = { session };
    // Settled by the first frame (VR is up: start() resolves) or by the session ending before
    // one (rejects, marked streamxrEndedAtOnce, so start() can ask once more).
    let firstFrameDone, firstFrameFailed;
    const firstFrame = new Promise((res, rej) => { firstFrameDone = res; firstFrameFailed = rej; });
    firstFrame.catch(() => {});                          // (handled by whoever awaits it)
    // The glass setting as remembered now (the popup may have switched it since the page
    // loaded; appearance-options.js).
    const AO = ns.vrAppearanceOptions;
    if (AO) AO.load();
    // The Passthrough rows (Settings → Appearance): shown when this session is see-through.
    if (AO) AO.setPassthroughSession({ offered: seeThrough });
    // Is the room showing now (the session is see-through and the Passthrough switch is on)?
    const roomShows = () => seeThrough && !!AO && AO.passthroughOn();
    try {
      // A private WebGL canvas the headset displays (not shown on the page). Prefers
      // WebGL 2; antialiasing is off (the headset's own resampling is enough and it costs
      // speed); no alpha so the picture is never see-through.
      const canvas = document.createElement('canvas');
      const opts = { xrCompatible: true, antialias: false, alpha: false };
      const gl = canvas.getContext('webgl2', opts) || canvas.getContext('webgl', opts);
      await gl.makeXRCompatible();
      // The drawing surface the headset shows, at the headset's recommended size (SteamVR's
      // render resolution decides it: a bigger framebufferScaleFactor is capped back to it,
      // docs/hardware.md).
      session.updateRenderState({ baseLayer: new XRWebGLLayer(session, gl) });
      // 'local' space: positions are measured from where you were when the session began.
      const refSpace = await session.requestReferenceSpace('local');

      if (ns.vrAppearanceOptions) ns.vrAppearanceOptions.useSite(provider);   // the site's colours (the chosen theme) for the panels
      // The site's side of this session: its actions and state for the panels, its ads,
      // its chevron panels.
      const siteSide = provider.session();

      let view = ns.videoView.create(gl, fmt);   // sphere, or cinema screen for flat videos
      // While no video plays: the placeholder picture (the site's logo, centred on a dark
      // 16:9 frame: placeholderCanvas) on the screen, uploaded once per view.
      let placeholder = null, placeholderFor = null;
      // While the site won't play its video (siteSide.poster(): picture URLs, best first, or
      // null): that picture on the screen instead (posterCanvas), uploaded once per view.
      let poster = { key: '', canvas: null, for: null };
      placeholderCanvas(provider).then(c => { placeholder = c; }, () => {});
      // Looked at again 1.5, 4 and 8 s in: a page that just opened (e.g. VR started by itself
      // from StreamXR Home) may not have drawn its logo yet, or may still show its plain one
      // (YouTube switches to its Premium logo a moment later). A different logo replaces it.
      for (const ms of [1500, 4000, 8000]) {
        setTimeout(() => {
          if (!active || active.session !== session) return;
          placeholderCanvas(provider).then(c => {
            if (c.logoKey && (!placeholder || c.logoKey !== placeholder.logoKey)) { placeholder = c; placeholderFor = null; }
          }, () => {});
        }, ms);
      }
      let lastHead = null;                    // where you were (and faced) at the last recenter: { position, yaw, pitch }

      // Formats offered in the VR panel, named in the interface language (asked each frame,
      // so a language change shows at once).
      const formatOptions = () => ns.formats.IDS.map(id => ({
        id, label: ns.formats.label(id), short: ns.formats.shortLabel(id),
      }));
      // Switch format without leaving VR: build the new view, place it, re-upload the frame.
      // `forAd`: a temporary switch to the cinema screen (or back) around an ad - the page's
      // format picker isn't told.
      const switchView = (next, forAd) => {
        if (!ns.formats.isFormat(next) || next === fmt) return;
        const old = view;
        view = ns.videoView.create(gl, next);
        if (view.place && lastHead) view.place(lastHead.position, lastHead.yaw, lastHead.pitch || 0);
        old.dispose();
        panelSafely('targets', () => panel.setTargets([view.interaction]));
        fmt = next;
        source.invalidate();                  // the new view needs the current frame
        if (!forAd) listener({ state: 'format', fmt });
      };

      // Ads (when the site has them) always play on the cinema screen (they're regular 2D
      // videos), then the video's own format comes back. adFmt = the format to return to,
      // null when no ad is on. After the ad, the format is checked again from the real
      // video (a check made during the ad can't see it) - unless you picked one by hand
      // during the ad.
      let adFmt = null, adPicked = false;
      const adNow = () => (siteSide.ad ? siteSide.ad() : null);
      // Called every frame: when an ad starts, remember the format and switch to the cinema
      // screen; when it ends, switch back (and re-check the format unless one was picked).
      const followAds = () => {
        const ad = adNow();
        if (ad && adFmt === null) { adFmt = fmt; adPicked = false; switchView('flat', true); }
        else if (!ad && adFmt !== null) {
          const back = adFmt; adFmt = null;
          switchView(back, true);
          if (!adPicked) recheckFormat();
        }
      };
      // A format chosen (or detected) during an ad is used once the ad is over.
      const setFormat = (next, picked) => {
        if (adFmt !== null) {
          if (ns.formats.isFormat(next)) { adFmt = next; if (picked) adPicked = true; listener({ state: 'format', fmt: next }); }
          return;
        }
        switchView(next);
      };
      // Detect the format again once the site has the video's details (twice: some details
      // arrive a little later). Used for a new video and after an ad. (frame-clock.js: the
      // page's own timers can be held back in VR.)
      const recheckFormat = () => {
        for (const ms of [1200, 3500]) {
          ns.frameClock.after(ms, () => {
            if (!active || active.session !== session || adNow()) return;
            const det = provider.detectFormat();
            if (det.fmt !== fmt) setFormat(det.fmt);
          });
        }
      };

      // Darkened video + pause symbol while paused. Optional.
      let pauseOverlay = null;
      try {
        const vaos = ns.gl.vertexArrays(gl);
        if (vaos && ns.pauseOverlay) pauseOverlay = ns.pauseOverlay.createPauseOverlay(gl, vaos);
      } catch (err) { console.warn('[streamxr] pause overlay disabled:', err); }

      // Captions over the video (the site's caption lines: siteSide.captions()). Optional.
      let captionsOverlay = null;
      try {
        const vaos = ns.gl.vertexArrays(gl);
        if (vaos && ns.captionsOverlay && siteSide.captions) captionsOverlay = ns.captionsOverlay.create(gl, vaos);
      } catch (err) { console.warn('[streamxr] captions disabled:', err); }

      // Controller models are optional: VR still works without them.
      let controllers = null;
      try { controllers = ns.controllers ? ns.controllers.create(gl) : null; }
      catch (err) { console.warn('[streamxr] controllers disabled:', err); }

      // yaw: the direction you faced at the last recenter (the sphere is turned by it);
      // wantRecenter: set by the grip / Recenter button, handled at the next frame;
      // notedLayer: the drawing surface the headset's optics were last recorded with (for the
      // Details panel): recorded again whenever the surface changes.
      let yaw = 0, wantRecenter = true, notedLayer = null;
      // A recenter you ask for (the Recenter button, Grip) fades: the view goes dark over
      // FADE_OUT ms, recenters while dark, and comes back over FADE_IN ms, so the world never
      // leaps (Android XR's motion guide). The first one, as VR starts, is instant.
      // recenterFade: { at (ms), done (recentered yet) } while a fade runs.
      const FADE_OUT = 120, FADE_IN = 180;
      let recenterFade = null, fadePass = null;
      try { fadePass = ns.fadePass ? ns.fadePass.create(gl) : null; } catch (err) { console.warn('[streamxr] recenter fade off:', err); }
      const askRecenter = () => {
        if (!fadePass) { wantRecenter = true; return; }
        if (!recenterFade) recenterFade = { at: performance.now(), done: false };
      };
      let headNow = [0, 0, 0];                // head position at the latest frame (for the Distance slider)

      // The shell's own settings: the cinema screen's distance (null on 180°/360°) and its
      // curve and glow (stored even while another format is showing, used when the screen is
      // next on).
      // The glow's, as the 2D Cinema tab wants them (cinema-options.js).
      const glowSettings = () => {
        const g = ns.cinemaScreen.glowPrefs(), S = ns.cinemaScreen.SETTINGS;
        return { glow: g.on, glowStrength: g.strength, defaultGlowStrength: S.glowStrength,
          glowReach: { value: g.reach, min: S.minGlowReach, max: S.maxGlowReach, default: S.glowReach } };
      };
      // Follow your head's, as the 2D Cinema tab wants them: { on, after, rate } with each
      // slider's { value, min, max, default }.
      const followView = () => {
        const f = ns.cinemaScreen.followPrefs(), S = ns.cinemaScreen.SETTINGS;
        return { on: f.on, after: { value: f.after, min: S.minFollowAfter, max: S.maxFollowAfter, default: S.followAfter },
          rate: { value: f.rate, min: S.minFollowRate, max: S.maxFollowRate, default: S.followRate } };
      };
      const viewSettings = () => ({
        distance: view.distance ? view.distance() : null,
        cinema: { active: ns.formats.isFlat(fmt), follow: followView(), ...ns.cinemaScreen.curvePrefs(), defaultAmount: ns.cinemaScreen.SETTINGS.curveAmount,
          ...glowSettings(),
          // 3D (side by side, top and bottom on the cinema screen): depth (-1..1) and Swap eyes
          stereo: ns.formats.isFlat(fmt) && (ns.formats.isSbs(fmt) || ns.formats.isTb(fmt)),
          ...(s => ({ depth: s.depth, swapEyes: s.swap }))(ns.cinemaScreen.stereoPrefs()),
          format: ns.formats.label(fmt) },
      });
      const setGlow = patch => {
        const g = ns.cinemaScreen.saveGlow(patch);
        if (view.setGlow) view.setGlow(g);
      };
      const setStereo = patch => {
        const s = ns.cinemaScreen.saveStereo(patch);
        if (view.setStereo) view.setStereo(s);
      };
      const setCurve = patch => {
        const c = ns.cinemaScreen.saveCurve(patch);
        if (view.setCurve) view.setCurve(c);
      };
      // Floating control panel + laser pointers. Optional too. Its actions are the site's
      // plus the shell's own (recenter, exit, formats, the cinema screen), and its state the
      // site's plus the format and the shell's settings.
      let panel = null;
      try {
        panel = ns.vrPanel ? ns.vrPanel.create(gl, {
          ...siteSide.actions,
          recenter: () => askRecenter(),
          exit: () => { endWhy('Exit VR in VR'); session.end(); },
          setFormat: next => setFormat(next, true),
          setDistance: metres => { if (view.setDistance) view.setDistance(metres, headNow); },
          setCurve, setGlow, setStereo,
          setFollow: patch => { ns.cinemaScreen.saveFollow(patch); followPrefAt = 0; },   // (Follow your head { on?, after?, rate? }: read again at once)
          state: () => ({ ...siteSide.state(), viewSettings: viewSettings(),
            format: { current: fmt, options: formatOptions() } }),            // what's on screen (cinema during ads)
        }, siteSide.site) : null;
      } catch (err) { console.warn('[streamxr] VR panel disabled:', err); }
      // Run a panel call; if it throws, log it and switch the panel off for the rest of the
      // session instead of breaking the video (the panel is optional).
      const panelSafely = (what, fn) => {
        if (!panel) return;
        try { fn(); } catch (err) { console.warn(`[streamxr] VR panel ${what} failed, turning it off:`, err); panel = null; }
      };

      panelSafely('targets', () => panel.setTargets([view.interaction]));   // cinema screen handles

      // Controller buttons -> actions (what each button does is listed in src/core/shared/controls.js).
      const input = ns.input.createInputHandler({
        toggle: () => provider.toggle(),
        // The stick turns the pages of a panel it points at, or scrolls a text panel (vr-panel),
        // instead of seeking; on a live stream that can't be rewound it doesn't seek at all.
        seek: (delta, src) => {
          const hand = src && src.handedness;
          if (panel && hand && (panel.stickPage(hand, Math.sign(delta)) || panel.stickScrolls(hand))) return;
          let live = null;
          try { live = siteSide.state().live; } catch (_) { /* no state: seek as before */ }
          if (live && !live.dvr) return;
          provider.seek(delta);
        },
        // Grip on the panel's grab bar moves the panel instead of recentering.
        recenter: src => { if (!(panel && src && panel.claimsGrip(src.handedness))) askRecenter(); },
        panel: () => panelSafely('toggle', () => panel.toggleVisible()),
        keyboard: () => panelSafely('keyboard', () => panel.toggleKeyboard()),
        reset: src => resetAll(src),
      }, ns.diagnostics.noteController);

      // The global reset (a hold binding in controls.js): every adjustable setting back to
      // its default - the cinema screen's size, distance, height and curve, the laser
      // steadiness, the glass look (on, at the default tint), the colour theme, the Safe Zone,
      // the auto-hide waits, the keyboard's style, language
      // and size, the interface language (back
      // to the browser's), the popup's passthrough checkbox - then a recenter, which puts
      // the video and the panels back in front of you at their default places. Which panel
      // is open and the tabs you were on are kept (they aren't settings). A long buzz says
      // it's done.
      const resetAll = src => {
        ns.cinemaScreen.resetPrefs();
        if (view.reset) view.reset();
        ns.vrLaserOptions.reset();
        ns.vrKeyboardOptions.reset();
        ns.vrAppearanceOptions.reset();
        ns.vrSafeZone.reset();
        ns.vrSafeZoneOptions.reset();
        ns.vrFadeOptions.reset();
        ns.i18n.setChoice('auto');
        ns.storage.remove('passthrough');                  // the popup's checkbox (next session)
        panelSafely('reset', () => panel.resetSettings());
        wantRecenter = true;
        try {
          const h = src && src.gamepad && src.gamepad.hapticActuators && src.gamepad.hapticActuators[0];
          if (h && h.pulse) h.pulse(0.8, 150);
        } catch (_) { /* no haptics */ }
      };

      // Follow your head (Settings → 2D Cinema, on a 2D video only): a lazy follow. While you
      // face more than followStart sideways (or followStartUp up or down) away from where the
      // layout faces, for the Delay setting's seconds (not while using a panel: pointing at
      // one, holding or dragging something, nor while looking at one), the screen and the
      // panels turn to where you face, easing in at the Speed setting, until within
      // followDone; glances don't move anything. Turns `yaw` and `pitch` (and lastHead) as a
      // recenter would, keeping where you were standing at the last one. (cinema-screen.js
      // SETTINGS: the numbers.) A recenter sets the pitch back to level.
      const D2R = Math.PI / 180;
      let awaySince = 0, following = false, lastFollowAt = 0, followPrefAt = 0, pitch = 0;
      let follow = { on: false, after: 1, rate: 2 };
      const wrapAngle = a => Math.atan2(Math.sin(a), Math.cos(a));
      function followHead(pose) {
        const now = performance.now(), dt = lastFollowAt ? Math.min(0.1, (now - lastFollowAt) / 1000) : 0;
        lastFollowAt = now;
        const S = ns.cinemaScreen.SETTINGS, videoFmt = adFmt !== null ? adFmt : fmt;
        if (now - followPrefAt > 500) { follow = ns.cinemaScreen.followPrefs(); followPrefAt = now; }   // (the settings, twice a second)
        const m = pose.transform.matrix, gaze = { origin: [m[12], m[13], m[14]], dir: [-m[8], -m[9], -m[10]] };
        if (!lastHead || videoFmt !== 'flat' || !follow.on || (panel && panel.engaged(gaze))) {
          awaySince = 0; following = false; return;
        }
        const offYaw = wrapAngle(M.yawOf(pose.transform.orientation) - yaw);
        const offPitch = Math.asin(Math.max(-1, Math.min(1, gaze.dir[1]))) - pitch;
        if (!following) {
          if (Math.abs(offYaw) < S.followStart * D2R && Math.abs(offPitch) < S.followStartUp * D2R) { awaySince = 0; return; }
          if (!awaySince) awaySince = now;
          if (now - awaySince < follow.after * 1000) return;
          following = true;
        }
        const k = 1 - Math.exp(-follow.rate * dt);
        yaw = wrapAngle(yaw + offYaw * k); pitch += offPitch * k;
        if (Math.abs(offYaw) < S.followDone * D2R && Math.abs(offPitch) < S.followDone * D2R) { following = false; awaySince = 0; }
        lastHead = { position: lastHead.position, yaw, pitch };
        try { if (view.place) view.place(lastHead.position, yaw, pitch); } catch (err) { console.warn('[streamxr] placing the video failed:', err); }
        panelSafely('placement', () => panel.place(lastHead.position, yaw, pitch));
      }


      // Opening another video (from a panel, or the site's autoplay) happens inside the page,
      // so the session keeps running. Re-check the format for the new video. (If an ad plays
      // first, the check runs again when it ends.)
      const stopNavigate = provider.onNavigate(() => recheckFormat());

      // For Copy details (diagnostics.js noteEnd): frames drawn, and failed video uploads in a row.
      let frames = 0, uploadFails = 0;
      const UPLOAD_TRIES = 90;                             // about a second of frames
      const startedAt = performance.now();

      // The render loop, once per headset frame. In order: follow the video element, read
      // the controllers, handle ads, recenter if asked, update the panel, upload a new video
      // frame if there is one, then draw: video, pause overlay, captions, panel, controllers, lasers.
      const onFrame = (_, frame) => {
        session.requestAnimationFrame(onFrame);
        if (++frames === 1) firstFrameDone();
        ns.frameClock.tick();                                // waits end on time even if the page's timers are held back
        const pose = frame.getViewerPose(refSpace);
        if (!pose) return;                                   // headset tracking lost this frame
        const hp = pose.transform.position;
        headNow = [hp.x, hp.y, hp.z];
        if (source.follow()) placeholderFor = null;          // the site swapped its <video> (or a video opened / went away)
        // The site's poster (a video it won't play): load it when it changes; none: the video again.
        const posterUrls = (siteSide.poster && siteSide.poster()) || null, posterKey = posterUrls ? posterUrls.join(' ') : '';
        if (posterKey !== poster.key) {
          const p = poster = { key: posterKey, canvas: null, for: null };
          if (posterUrls) posterCanvas(posterUrls).then(c => { p.canvas = c; }, () => {});
          else { placeholderFor = null; source.invalidate(); }   // (the video's frame again, even paused)
        }
        input.poll(session.inputSources);
        try { followAds(); } catch (err) { console.warn('[streamxr] ad handling failed:', err); }
        // A recenter fade (askRecenter): recenter once the view is fully dark; how dark it is
        // now (veil, 0..1) is drawn over everything at the end of the frame.
        let veil = 0;
        if (recenterFade) {
          const e = performance.now() - recenterFade.at;
          if (!recenterFade.done && e >= FADE_OUT) { wantRecenter = true; recenterFade.done = true; }
          veil = e < FADE_OUT ? e / FADE_OUT : 1 - (e - FADE_OUT) / FADE_IN;
          if (e >= FADE_OUT + FADE_IN) recenterFade = null;
        }
        // Recenter: take the direction you're facing now as "front", and put the video and
        // panel there.
        if (wantRecenter) {
          yaw = M.yawOf(pose.transform.orientation);
          wantRecenter = false;
          pitch = 0;
          lastHead = { position: pose.transform.position, yaw, pitch };
          try { if (view.place) view.place(lastHead.position, yaw); } catch (err) { console.warn('[streamxr] placing the video failed:', err); }
          panelSafely('placement', () => panel.place(pose.transform.position, yaw));
        }
        followHead(pose);
        panelSafely('update', () => panel.update(frame, refSpace, session.inputSources, performance.now(), pose.transform.position));

        // Copy the video's newest frame to the GPU (only when there is one, and the video
        // has data). A refused frame (cross-origin) ends the session with a message. While
        // the site gives a poster, that shows instead (once per view).
        if (poster.key) {
          if (poster.canvas && poster.for !== view) { view.upload(poster.canvas); poster.for = view; }
        } else if (source.hasNewFrame()) {
          // A refused frame (SecurityError: cross-origin) ends VR at once; any other failure
          // (e.g. a hardware-decoded video's first frame not ready yet) is tried again on the
          // next frames, and ends VR only after UPLOAD_TRIES in a row.
          try {
            view.upload(source.element());
            source.uploaded();
            uploadFails = 0;
          } catch (err) {
            const refused = err && err.name === 'SecurityError';
            if (++uploadFails === 1) console.warn('[streamxr] video frame upload failed, trying again:', err);
            if (refused || uploadFails >= UPLOAD_TRIES) {
              listener({ state: 'error', message: refused
                ? ns.i18n.t('vr.blockedFrames', { site: provider.name })
                : ns.i18n.t('vr.cantRead', { error: err && err.message }) });
              endWhy(`video frame: ${err && err.name}: ${err && err.message}`);
              session.end();
              return;
            }
          }
        } else if (!source.element() && placeholder && placeholderFor !== view) {
          view.upload(placeholder);                           // no video: the placeholder, once per view
          placeholderFor = view;
        }

        const layer = session.renderState.baseLayer;
        if (layer !== notedLayer) { ns.diagnostics.noteHeadset(session, layer, pose); notedLayer = layer; }
        gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer);
        // With the room showing: cleared to black at 1 - Passthrough strength (Settings →
        // Appearance), so the headset blends the room in at that strength. Otherwise opaque
        // black, as in VR (in a see-through session too, with the switch off).
        gl.clearColor(0, 0, 0, roomShows() ? 1 - AO.passthrough() : 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        // The cinema screen over the room: solid unless Through the video lets some of it in
        // (up to as much as around it). The sphere (360° / VR180) is always drawn solid.
        if (view.setFrameAlpha) view.setFrameAlpha(roomShows() ? 1 - (ns.vrCinemaOptions ? ns.vrCinemaOptions.throughVideo() : 0) * AO.passthrough() : 1);
        view.draw(pose, layer, yaw);
        if (pauseOverlay) {
          // Pin the pause symbol (and buffering spinner) to the video: the cinema screen's centre, or the front of the
          // 180°/360° video (where you recentered), 2 m away at eye height.
          let anchor = view.pauseAnchor ? view.pauseAnchor() : null;
          if (!anchor && lastHead) {
            const p = lastHead.position, d = ns.pauseOverlay.SETTINGS.distance;
            const yaw = lastHead.yaw;
            anchor = {
              position: [p.x - Math.sin(yaw) * d, p.y, p.z - Math.cos(yaw) * d],
              right: [Math.cos(yaw), 0, -Math.sin(yaw)], up: [0, 1, 0],   // upright, facing the recenter spot
            };
          }
          // Buffering shows the loading spinner in the same spot.
          // (with no video, nothing to pause or wait for)
          const playing = !!source.element();
          try { pauseOverlay.draw(pose, layer, playing && provider.isPaused(), performance.now(), anchor, playing && provider.buffering()); }
          catch (err) { console.warn('[streamxr] pause overlay failed, turning it off:', err); pauseOverlay = null; }
        }
        // Captions over the bottom of the video (the cinema screen's captionAnchor; on
        // 180°/360° below your view).
        if (captionsOverlay) {
          try { captionsOverlay.draw(pose, layer, siteSide.captions(), view.captionAnchor ? view.captionAnchor() : null); }
          catch (err) { console.warn('[streamxr] captions failed, turning them off:', err); captionsOverlay = null; }
        }
        // The panels, with the video behind them for the glass look (none while the room shows:
        // the camera image never reaches the page, so passthrough gets the tint alone).
        panelSafely('drawing', () => panel.drawPanel(pose, layer, !roomShows() && view.backdrop ? view.backdrop() : null));

        // The controllers and lasers only while the session is fully visible: with the SteamVR
        // dashboard (or another overlay) open it's 'visible-blurred' and the browser gets no
        // controller updates, so they'd stay frozen in the air; they come back when it closes.
        if (!session.visibilityState || session.visibilityState === 'visible') {   // (no visibilityState: an older browser)
          if (controllers) {
            try { controllers.draw(frame, refSpace, pose, layer, session.inputSources, panel ? panel.iconSwaps() : null, input.holds()); }
            catch (err) { console.warn('[streamxr] controller drawing failed, turning it off:', err); controllers = null; }
          }
          panelSafely('laser drawing', () => panel.drawLasers(pose, layer, controllers ? controllers.alphas() : null));
        }
        // The recenter fade's veil, over everything.
        if (veil > 0 && fadePass) {
          try { fadePass.draw(veil, layer); } catch (err) { console.warn('[streamxr] recenter fade failed, turning it off:', err); fadePass = null; }
        }
      };

      // Session over (you took the headset off, pressed Exit VR, or an error ended it):
      // stop listening, free everything on the GPU, and tell the panel.
      session.addEventListener('end', () => {
        const why = active && active.why;                  // (set when StreamXR itself ended it)
        if (ns.diagnostics.noteEnd) {
          ns.diagnostics.noteEnd({ why: why || 'ended by the browser or headset',
            frames, seconds: Math.round((performance.now() - startedAt) / 100) / 10 });
        }
        active = null;
        if (AO) AO.setPassthroughSession(null);
        source.stop();
        stopNavigate();
        try { if (pauseOverlay) pauseOverlay.dispose(); if (captionsOverlay) captionsOverlay.dispose(); if (controllers) controllers.dispose(); if (fadePass) fadePass.dispose(); if (panel) panel.dispose(); view.dispose(); } catch (_) { /* context going away anyway */ }
        const lose = gl.getExtension('WEBGL_lose_context');
        if (lose) lose.loseContext();
        // Ended before its first frame: start() hears it, not the listener; closed by the
        // browser or headset (not by StreamXR), start() may ask again.
        if (frames === 0) {
          const err = new Error(why ? `${why} before VR started` : ns.i18n.t('vr.endedAtOnce'));
          err.streamxrEndedAtOnce = !why; err.streamxrStep = 'first frame';
          firstFrameFailed(err);
        } else listener({ state: 'ended' });
      });
      session.requestAnimationFrame(onFrame);
      if (source.element() && provider.isPaused()) provider.toggle();   // start playing if it was paused on the desktop
    } catch (err) {
      active = null;
      source.stop();
      session.end().catch(() => {});
      throw err;
    }
    return firstFrame;                                   // VR is up once the headset asks for a frame
  }

  // Why the running session is ending, for Copy details (the first reason given wins).
  function endWhy(why) { if (active && !active.why) active.why = why; }

  // Leave VR (no-op if no session is running): the popup's Exit VR, another tab's Exit VR there.
  function end() { if (active) { endWhy('Exit VR from the page'); active.session.end(); } }

  ns.xrSession = { start, end, isActive: () => !!active };
})(globalThis.__streamxr = globalThis.__streamxr || {});
