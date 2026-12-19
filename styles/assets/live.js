/* Detect the latest GitHub releases directly, with the scheduled snapshot as fallback. */
(() => {
  const D = window.FOLIA;
  if (!D) return;

  const statusEls = Array.from(document.querySelectorAll('[data-release-status]'));
  const syncDateEls = Array.from(document.querySelectorAll('[data-sync-date]'));
  const REPOS = {
    main: 'chthollyphile/folia-major',
    lite: 'furry-maimai-fork/folia-lite',
    winlite: 'furry-maimai-fork/folia-lite-win',
  };

  const setStatus = (text, state) => {
    statusEls.forEach((el) => {
      el.textContent = text;
      el.classList.remove('is-loading', 'is-live', 'is-fallback');
      if (state) el.classList.add(state);
    });
  };

  const applyRelease = (channel, rel) => {
    if (!rel || !rel.tag) return false;
    const version = String(rel.tag).replace(/^v/, '');
    const isLite = channel === 'lite';
    const isWinLite = channel === 'winlite';
    const list = isWinLite ? D.winLiteVersions : isLite ? D.liteVersions : D.mainVersions;
    const size = isWinLite
      ? (rel.sizes && rel.sizes.windows) || D.limits.winlite
      : isLite
        ? (rel.sizes && rel.sizes.android) || D.limits.lite
        : (rel.sizes && rel.sizes.windows) || D.limits.main;

    D.latest[channel] = version;
    D.assets[channel] = rel.assets || {};
    D.downloads[channel] = rel.downloads || {};

    list.forEach((item) => { item.latest = item.v === version; });
    const existing = list.find((item) => item.v === version);
    if (existing) {
      existing.date = rel.date || existing.date;
      // data.js 里的版本说明是手写的，比 Release 正文第一条摘要更贴切；已有说明时保留它。
      if (!existing.note) existing.note = rel.note || existing.note;
      existing.size = size;
    } else {
      list.unshift({
        v: version,
        date: rel.date || '—',
        latest: true,
        size,
        note: rel.note || 'GitHub 最新发行版。',
      });
    }

    if (rel.sizes) {
      Object.entries(rel.sizes).forEach(([key, value]) => {
        if (value) D.sizes[key] = value;
      });
      if (!isLite && rel.sizes.windows) D.limits.main = rel.sizes.windows;
      if (isLite && rel.sizes.android) D.limits.lite = rel.sizes.android;
      if (isWinLite && rel.sizes.windows) D.limits.winlite = rel.sizes.windows;
    }
    return true;
  };

  const updatePageMeta = (data) => {
    const main = data.main || {};
    const date = main.date || D.mainVersions[0].date;
    document.querySelectorAll('[data-live-version]').forEach((el) => { el.textContent = `v${D.latest.main}`; });
    document.querySelectorAll('[data-hero-version]').forEach((el) => { el.textContent = D.latest.main; });
    document.querySelectorAll('[data-hero-date]').forEach((el) => { el.textContent = date; });
    document.querySelectorAll('[data-alt-link]').forEach((a) => {
      const key = a.dataset.altLink;
      const href = (D.assets.main && D.assets.main[key]) || D.fileFor('main', key, D.latest.main);
      if (href) a.href = href;
    });
    syncDateEls.forEach((el) => {
      const stamp = data.generatedAt ? new Date(data.generatedAt) : new Date();
      const y = stamp.getFullYear();
      const m = String(stamp.getMonth() + 1).padStart(2, '0');
      const d = String(stamp.getDate()).padStart(2, '0');
      const label = data.live ? '实时检测于' : '快照同步于';
      el.textContent = `版本数据${label} ${y}.${m}.${d}`;
    });
  };

  const dateFromIso = (value) => {
    if (!value) return '';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  };

  const summaryFromBody = (body) => {
    const lines = String(body || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[*_`>|]/g, '')
      .split(/\r?\n/)
      .map((part) => part.trim().replace(/^[-•]\s*/, ''))
      .filter((part) => part && !part.startsWith('#') && !part.startsWith('---') && !part.startsWith('```') && !part.startsWith('http'));
    const bullets = lines.filter((line) => /^(修复|新增|优化|支持|调整|改进|变更|合入)/.test(line));
    return (bullets[0] || lines.find((line) => line.length >= 12) || 'GitHub 最新发行版。').slice(0, 110);
  };

  const formatSize = (bytes) => {
    if (!bytes) return '';
    if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
    return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  };

  const normalizeRelease = (channel, release) => {
    const assets = {};
    const sizes = {};
    const downloads = {};
    const list = Array.isArray(release.assets) ? release.assets : [];
    list.forEach((asset) => {
      const name = String(asset.name || '').toLowerCase();
      const url = asset.browser_download_url;
      if (!url) return;
      if (channel === 'lite') {
        if (!name.endsWith('.apk')) return;
        const isGecko = name.includes('gecko');
        if (isGecko) {
          assets.gecko = url;
          sizes.gecko = formatSize(asset.size);
          downloads.gecko = Number(asset.download_count || 0);
        } else {
          assets.android = url;
          sizes.android = formatSize(asset.size);
          downloads.android = Number(asset.download_count || 0);
        }
        return;
      }
      if (channel === 'winlite') {
        if (!name.endsWith('.exe')) return;
        assets.windows = url;
        sizes.windows = formatSize(asset.size);
        downloads.windows = Number(asset.download_count || 0);
        return;
      }
      if (name.endsWith('.exe')) {
        assets.windows = url;
        downloads.windows = Number(asset.download_count || 0);
      } else if (name.endsWith('.dmg') && (name.includes('arm64') || name.includes('aarch64'))) assets.macos = url;
      else if (name.endsWith('.dmg') && (name.includes('x64') || name.includes('intel') || name.includes('amd64'))) assets.macosIntel = url;
      else if (name.endsWith('.deb')) assets.linux = url;
      else if (name.endsWith('.rpm')) assets.linuxRpm = url;
      else if (name.endsWith('.tar.gz')) assets.linuxTar = url;
      if (asset.size) {
        if (name.endsWith('.exe')) sizes.windows = formatSize(asset.size);
        if (name.endsWith('.dmg') && assets.macos === url) sizes.macos = formatSize(asset.size);
        if (name.endsWith('.deb')) sizes.linux = formatSize(asset.size);
      }
    });
    return {
      tag: release.tag_name,
      date: dateFromIso(release.published_at || release.created_at),
      publishedAt: release.published_at,
      url: release.html_url,
      note: summaryFromBody(release.body),
      assets,
      sizes,
      downloads,
    };
  };

  const fetchLatest = async (channel) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    try {
      const response = await fetch(`https://api.github.com/repos/${REPOS[channel]}/releases/latest`, {
        headers: { Accept: 'application/vnd.github+json' },
        cache: 'no-store',
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const release = await response.json();
      if (!release || !release.tag_name) throw new Error('Invalid release');
      return normalizeRelease(channel, release);
    } finally {
      clearTimeout(timer);
    }
  };

  const loadSnapshot = async () => {
    const response = await fetch(`data/releases.json?ts=${Date.now()}`, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (!data || !data.main || !data.main.tag) throw new Error('Invalid release snapshot');
    // 每个版本自己的下载次数（版本选择器切旧版本时要用）。
    if (data.downloadsByVersion) D.downloadsByVersion = data.downloadsByVersion;
    applyRelease('main', data.main);
    if (data.lite && data.lite.tag) applyRelease('lite', data.lite);
    if (data.winlite && data.winlite.tag) applyRelease('winlite', data.winlite);
    updatePageMeta(data);
    return data;
  };

  const refreshUi = () => {
    window.FoliaUI?.refresh();
    window.FoliaSite?.refreshArchive?.();
  };

  const load = async () => {
    if (window.location.protocol === 'file:' && !window.__FOLIA_FORCE_LIVE__) {
      setStatus('使用内置版本快照', 'is-fallback');
      return;
    }

    let snapshot = null;
    try {
      snapshot = await loadSnapshot();
      refreshUi();
      setStatus(`正在直接检测 GitHub 最新版 · 快照 v${D.latest.main}`, 'is-loading');
    } catch {
      setStatus('正在直接检测 GitHub 最新版…', 'is-loading');
    }

    const results = await Promise.allSettled([fetchLatest('main'), fetchLatest('lite'), fetchLatest('winlite')]);
    let liveCount = 0;
    let mainDate = snapshot?.main?.date || D.mainVersions[0].date;
    results.forEach((result, index) => {
      if (result.status !== 'fulfilled') return;
      const channel = index === 0 ? 'main' : index === 1 ? 'lite' : 'winlite';
      const rel = result.value;
      if (!rel?.tag) return;
      liveCount += 1;
      applyRelease(channel, rel);
      if (channel === 'main') mainDate = rel.date || mainDate;
    });

    refreshUi();
    updatePageMeta({ main: { date: mainDate }, generatedAt: new Date().toISOString(), live: liveCount > 0 });

    if (liveCount > 0) {
      setStatus(`已直接检测 GitHub 最新版 · Folia v${D.latest.main} / Lite v${D.latest.lite}`, 'is-live');
    } else if (snapshot) {
      setStatus(`GitHub 直连检测失败，使用版本快照 · Lite v${D.latest.lite}`, 'is-fallback');
    } else {
      setStatus(`使用内置版本快照 · Folia v${D.latest.main} / Lite v${D.latest.lite}`, 'is-fallback');
    }
  };

  window.FoliaLiveReady = load();
})();
