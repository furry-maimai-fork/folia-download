/* In-page browser: online demo, mod catalog, cloud cache and QA all open
 * inside the current page. No target=_blank navigation is left for these. */
(() => {
  const ONLINE_URL = 'https://www.bilibili.com/toy/foila';
  const CLOUD_URL = 'themes/index.html?v=static24';
  const inlineGuide = document.querySelector('[data-guide-clip]');
  let guideTime = 0;
  let guideHeld = false;
  const isGuide = value => value === 'qa' || value === 'demo';

  const root = document.createElement('div');
  root.className = 'embed-browser';
  root.setAttribute('data-embed-browser', '');
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML = `
    <header class="embed-head">
      <a class="embed-brand" href="index.html"><img src="styles/assets/icon.svg" alt="">Folia</a>
      <div class="embed-title"><b data-embed-title>内嵌页面</b><small data-embed-domain></small></div>
      <div class="embed-actions">
        <button class="embed-action" type="button" data-embed-reload>刷新</button>
        <a class="embed-action" data-embed-external href="#" target="_blank" rel="noreferrer">新窗口</a>
        <button class="embed-close" type="button" data-embed-close aria-label="关闭内嵌页面"><span></span><span></span></button>
      </div>
    </header>
    <div class="embed-body">
      <iframe class="embed-frame" data-embed-frame title="内嵌页面" allow="fullscreen; clipboard-read; clipboard-write" referrerpolicy="no-referrer-when-downgrade"></iframe>
      <div class="embed-mods" data-embed-mods hidden></div>
      <div class="embed-loading" data-embed-loading>正在加载页面…</div>
      <div class="embed-note">如果页面空白，点右上角「新窗口」打开</div>
    </div>`;
  document.body.appendChild(root);

  let frame = root.querySelector('[data-embed-frame]');
  let revision = 0;
  const modsBox = root.querySelector('[data-embed-mods]');
  const loading = root.querySelector('[data-embed-loading]');
  const titleEl = root.querySelector('[data-embed-title]');
  const domainEl = root.querySelector('[data-embed-domain]');
  const external = root.querySelector('[data-embed-external]');
  const note = root.querySelector('.embed-note');
  const closeBtn = root.querySelector('[data-embed-close]');
  const reloadBtn = root.querySelector('[data-embed-reload]');
  let mode = '';
  let market;
  const page = [...document.querySelectorAll('body > main, body > footer')];
  function leaveMarket() {
    if (mode !== 'mods') return;
    market.suspend();
    page.forEach(node => { node.inert = false; });
  }
  const setNavActive = value => document.dispatchEvent(new CustomEvent('folia:embed', { detail: value }));
  let lastFocus = null;

  root.inert = true;

  const setLoading = (on) => {
    loading.classList.toggle('is-hidden', !on);
  };

  const modeOfHref = (href) => {
    if (!href) return '';
    if (href.includes('bilibili.com/toy/foila')) return 'online';
    if (href.includes('folium-compound.cielaniska.top')
      && !href.includes('/downloads/')
      && !href.includes('/previews/')) return 'mods';
    if (href.includes('/themes/index.html') || href.includes('api.folia-ce.cn/stage')) return 'cloud';
    if (/(^|\/)qa\.html(?:[?#]|$)/.test(href))
      return new URL(href, document.baseURI).searchParams.has('demo') ? 'demo' : 'qa';
    return '';
  };

  // Keep the loading cover until the *current* document has a painted
  // frame. Neither an old URL nor about:blank can dismiss a new cover.
  const navigate = (url) => {
    const turn = ++revision;
    const next = frame.cloneNode(false);
    next.hidden = false;
    next.removeAttribute('src');
    setLoading(true);
    note.classList.remove('is-hidden');
    next.addEventListener('load', () => {
      if (revision !== turn) return;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (revision !== turn || frame !== next) return;
        setLoading(false);
        note.classList.add('is-hidden');
      }));
    }, { once: true });
    next.src = url;
    frame.replaceWith(next);
    frame = next;
  };

  const showFrame = (nextMode, url) => {
    leaveMarket();
    delete root.dataset.marketOpen;
    mode = nextMode;
    modsBox.hidden = true;
    navigate(url);
    const titles = { online:'在线体验', cloud:'主题', demo:'实机演示', qa:'常见问题' };
    titleEl.textContent = window.__siteI18n.translate(titles[nextMode]);
    domainEl.textContent = nextMode === 'cloud' ? '内置演示 · 24 个主题' : isGuide(nextMode) ? 'Folia Lite' : url.replace(/^https?:\/\//, '').replace(/\?.*$/, '');
    external.href = isGuide(nextMode) ? url.replace('embed=1&', '') : url;
    external.hidden = false;
    reloadBtn.hidden = false;
    root.inert = false;
    document.body.classList.add('embed-open');
    root.classList.add('is-open');
    root.setAttribute('aria-hidden', 'false');
    setNavActive(nextMode);
  };

  const closeMobileMenu = () => {
    document.body.classList.remove('nav-open');
    document.querySelector('[data-menu-toggle]')?.setAttribute('aria-expanded', 'false');
    const menu = document.querySelector('[data-mobile-nav]');
    if (menu) {
      menu.inert = true;
      menu.setAttribute('aria-hidden','true');
    }
  };

  const open = (nextMode, start = 0) => {
    if (!mode) lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeMobileMenu();
    root.querySelector('.embed-body').scrollTop = 0;
    if (nextMode === 'mods') {
      if (mode === 'mods') return;
      ++revision;
      mode = 'mods';
      root.dataset.marketOpen = '';
      frame.hidden = true;
      frame.src = 'about:blank';
      modsBox.hidden = false;
      note.classList.add('is-hidden');
      root.inert = false;
      document.body.classList.add('embed-open');
      root.classList.add('is-open');
      root.setAttribute('aria-hidden', 'false');
      setLoading(false);
      setNavActive(mode);
      if (!market) market = window.createFoliaMarket(modsBox, close);
      market.open();
      page.forEach(node => { node.inert = true; });
      return;
    }
    if (isGuide(nextMode)) {
      guideTime = start;
      guideHeld = false;
      const params = new URLSearchParams({
        embed: '1', theme: document.documentElement.dataset.theme, lang: window.__siteI18n.lang,
      });
      if (nextMode === 'demo') params.set('demo', '1');
      if (start) params.set('t', start.toFixed(3));
      showFrame(nextMode, 'qa.html?' + params);
    } else {
      showFrame(nextMode, nextMode === 'online' ? ONLINE_URL : CLOUD_URL);
    }
  };

  const close = () => {
    if (!mode) return;
    const turn = ++revision;
    const returnTo = lastFocus;
    if (isGuide(mode)) {
      frame.contentWindow?.postMessage({ foliaGuide: 'suspend' }, '*');
      if (mode === 'demo' && inlineGuide?.readyState >= 1 && !inlineGuide.error) {
        inlineGuide.toggleAttribute('data-held',guideHeld);
        inlineGuide.currentTime = Math.min(guideTime, inlineGuide.duration);
      }
    }
    leaveMarket();
    root.classList.remove('is-open');
    // aria-hidden must not hide a focused descendant. Move focus back to the
    // element that opened the panel before the panel becomes hidden.
    if (returnTo && returnTo.isConnected && !root.contains(returnTo) && !returnTo.closest('[inert],dialog:not([open])')) returnTo.focus({preventScroll:true});
    else document.querySelector('.brand')?.focus({preventScroll:true});
    root.setAttribute('aria-hidden', 'true');
    root.inert = true;
    document.body.classList.remove('embed-open');
    mode = '';
    setNavActive('');
    // Keep the frame visible until its last exposed strip leaves the page.
    const settle = root.getAnimations().map(anim=>anim.finished);
    Promise.allSettled(settle).then(()=>{
      if (turn === revision && !mode) frame.src='about:blank';
    });
  };

  reloadBtn.addEventListener('click', () => {
    if (mode && mode !== 'mods') navigate(frame.getAttribute('src'));
  });
  closeBtn.addEventListener('click', close);
  window.addEventListener('message', event => {
    if (event.source !== frame.contentWindow || !isGuide(mode)) return;
    const data = event.data;
    if (Number.isFinite(data?.foliaGuideTime)) guideTime = Math.max(0, data.foliaGuideTime);
    if (typeof data?.foliaGuideHeld === 'boolean') guideHeld = data.foliaGuideHeld;
    if (data?.foliaGuide === 'close') close();
  });
  document.addEventListener('folia:language', () => {
    if (isGuide(mode)) frame.contentWindow?.postMessage({ foliaLanguage: window.__siteI18n.lang }, '*');
  });
  external.addEventListener('click', (event) => {
    // Let the real link open outside; this is the explicit fallback.
    event.stopPropagation();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || event.repeat || !mode) return;
    if (document.body.classList.contains('nav-open')) return;
    if (mode === 'mods' && market.back()) return;
    close();
  });

  root.addEventListener('click', (event) => {
    if (event.target === root) close();
  });

  document.addEventListener('click', (event) => {
    const anchor = event.target.closest('a[href]');
    if (!anchor || anchor.closest('[data-embed-browser]')) return;
    const href = anchor.getAttribute('href') || '';
    if (mode && anchor.closest('.site-header, .mobile-nav') && href.startsWith('#')) {
      // Section nav is the way back from an embedded view.
      close();
      return;
    }
    const nextMode = modeOfHref(anchor.href);
    if (!nextMode) return;
    // QA links are in-page switches too; direct qa.html remains available.
    event.preventDefault();
    const resume = anchor.classList.contains('guide-phone') && inlineGuide && !inlineGuide.ended;
    open(nextMode, resume ? inlineGuide.currentTime : 0);
  });

  window.FoliaEmbed = { open, close };

  // Optional deep link for sharing a particular in-page view.
  const initial = new URLSearchParams(location.search).get('embed');
  if (initial && ['online', 'cloud', 'mods', 'qa', 'demo'].includes(initial)) {
    window.setTimeout(() => open(initial), 250);
  } else if (/^#mod-/.test(location.hash)) {
    // Old per-mod links (including catalog v3 / #mod-<id> delisted notices)
    // open the in-page market, which resolves the id against its catalog.
    window.setTimeout(() => open('mods'), 250);
  }
})();
