// StreamXR's own warnings and errors (page world): ns.log.warn(...) / ns.log.error(...) print
// to the console as console.warn / console.error do, and tell whoever listens (diagnostics.js
// keeps the recent ones for the popup's Details). Loaded first, so every file can use it.
// StreamXR never wraps the page's own console: a wrapper would put StreamXR's code at the top
// of every warning the site logs, and Chrome would list those under the extension.
//   ns.log.warn(...args), ns.log.error(...args)   (the text starts with '[streamxr]')
//   ns.log.listen(fn(level, args)) -> stop()       also gets the ones logged before it listened
(function (ns) {
  'use strict';

  const listeners = new Set();
  const early = [];                         // logged before anyone listened: [level, args] (at most 10)
  function say(level, args) {
    if (!listeners.size) { early.push([level, args]); if (early.length > 10) early.shift(); }
    for (const fn of listeners) { try { fn(level, args); } catch (_) { /* never let the log fail */ } }
    console[level](...args);
  }
  function listen(fn) {
    for (const [level, args] of early.splice(0)) { try { fn(level, args); } catch (_) { /* as above */ } }
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  ns.log = { warn: (...args) => say('warn', args), error: (...args) => say('error', args), listen };
})(globalThis.__streamxr = globalThis.__streamxr || {});
