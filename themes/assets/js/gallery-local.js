/* Static adapter for the real Folia public gallery frontend.
 * The page is a built-in demo only: 24 themes, all detail HTML embedded in
 * gallery-builtins.js. There is no search, no API call and no database load.
 */
(() => {
  'use strict';
  const details = window.FOLIA_BUILTIN_DETAILS || {};
  const nativeFetch = window.fetch.bind(window);
  const canonical = location.href.split('#')[0].split('?')[0];

  function reply(html, status) {
    return { ok: status >= 200 && status < 300, status, text: async () => html };
  }
  function stopped(signal) {
    if (!signal || !signal.aborted) return false;
    const error = new Error('The operation was aborted.');
    error.name = 'AbortError';
    return error;
  }

  // The upstream reader calls fetch() for an entry document. Serve the embedded
  // static demo for that key instead; anything else is not a gallery resource.
  window.fetch = async function builtinGalleryFetch(input, init = {}) {
    const raw = typeof input === 'string' ? input : input && input.url ? input.url : String(input);
    const keyMatch = raw.match(/[?&]entry=([a-f0-9]{32})(?:[&#]|$)/i) || raw.match(/\/stage\/entry\/([a-f0-9]{32})(?:[/?#]|$)/i);
    if (!keyMatch) return nativeFetch(input, init);
    const abort = stopped(init && init.signal);
    if (abort) throw abort;
    const html = details[keyMatch[1].toLowerCase()];
    if (!html) return reply('<!doctype html><html lang="zh-CN"><head><title>未找到主题 - Folia</title></head><body></body></html>', 404);
    return reply('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">' + html + '</body></html>', 200);
  };

  // Keep the address on the static HTML file while preserving the gallery's
  // own history state for its reader / back transition.
  for (const method of ['replaceState', 'pushState']) {
    const original = history[method].bind(history);
    history[method] = function builtinGalleryHistory(data, unused, url) {
      if (typeof url === 'string' && (url === '/stage' || url.startsWith('/stage?') || url.includes('/stage/entry/') || url.includes('entry='))) url = canonical;
      return original(data, unused, url);
    };
  }

  // A direct ?entry=<md5> link works for any of the 24 baked-in themes.
  document.addEventListener('DOMContentLoaded', () => {
    const match = location.search.match(/[?&]entry=([a-f0-9]{32})/i);
    if (!match) return;
    const row = [...document.querySelectorAll('.song')].find((item) => item.dataset.entry === match[1].toLowerCase());
    if (row) row.click();
  });

  window.FoliaGalleryLocal = Object.freeze({ builtinCount: Object.keys(details).length });
})();
