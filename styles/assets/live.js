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
    kotlin: 'yue784/Folia-kotlin-android',
  };

  const setStatus = (text, state) => {
    statusEls.forEach((el) => {
      el.textContent = text;
      el.classList.remove('is-loading', 'is-live', 'is-fallback');
      if (state) el.classList.add(state);
    });
  };

  // D.sizes 是页面按当前平台取体积的扁平表。PC版版和Win Lite版的 Windows
  // 安装包都叫 windows，但体积不同：精简版的体积只能写进 D.sizes.winlite，
  // 不能覆盖 D.sizes.windows（否则完整版会显示成精简版的 20.7 MB）。
  const applySizes = (channel, sizes) => {
    if (!sizes) return;
    if (channel === 'winlite') {
      if (sizes.windows) {
        D.sizes.winlite = sizes.windows;
        D.limits.winlite = sizes.windows;
      }
      return;
    }
    // Kotlin 原生版和安卓精简版都产出 APK：体积单独存到 sizes.kotlin，
    // 避免覆盖 D.sizes.android（否则安卓精简版会显示成 Kotlin 的体积）。
    if (channel === 'kotlin') {
      if (sizes.android) {
        D.sizes.kotlin = sizes.android;
        D.limits.kotlin = sizes.android;
      }
      return;
    }
    const keys = channel === 'lite' ? ['android', 'gecko'] : ['windows', 'macos', 'linux'];
    keys.forEach((key) => {
      if (sizes[key]) D.sizes[key] = sizes[key];
    });
    const primary = channel === 'lite' ? 'android' : 'windows';
    if (sizes[primary]) D.limits[channel] = sizes[primary];
  };

  const applyRelease = (channel, rel) => {
    if (!rel || !rel.tag) return false;
    const version = String(rel.tag).replace(/^v/, '');
    const isLite = channel === 'lite';
    const isWinLite = channel === 'winlite';
    const isKotlin = channel === 'kotlin';
    const list = isKotlin
      ? D.kotlinVersions
      : isWinLite ? D.winLiteVersions : isLite ? D.liteVersions : D.mainVersions;
    const size = isKotlin
      ? (rel.sizes && rel.sizes.android) || D.limits.kotlin
      : isWinLite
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

    applySizes(channel, rel.sizes);
    return true;
  };

  const updatePageMeta = (data) => {
    const main = data.main || {};
    const date = main.date || D.mainVersions[0].date;
    document.querySelectorAll('[data-live-version]').forEach((el) => { el.textContent = `v${D.latest.main}`; });
    document.querySelectorAll('[data-hero-version]').forEach((el) => { el.textContent = D.latest.main; });
    document.querySelectorAll('[data-hero-date]').forEach((el) => { el.textContent = date; });
    document.querySelectorAll('[data-lite-download]').forEach(link=>{
      link.href=D.fileFor('lite','android',D.latest.lite);
      link.dataset.dlmSize=D.sizes.android;
    });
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
      if (channel === 'kotlin') {
        if (!name.endsWith('.apk')) return;
        assets.android = url;
        sizes.android = formatSize(asset.size);
        downloads.android = Number(asset.download_count || 0);
        return;
      }
      // 同一个 Release 里还有 arm64 / aarch64 的包。只按后缀取最后一个，
      // 会把 amd64 的 Linux 安装包换成 arm64 的；每种平台按文件名精确匹配。
      if (name.endsWith('.exe')) {
        assets.windows = url;
        downloads.windows = Number(asset.download_count || 0);
        if (asset.size) sizes.windows = formatSize(asset.size);
      } else if (/-arm64\.dmg$/.test(name)) {
        assets.macos = url;
        if (asset.size) sizes.macos = formatSize(asset.size);
      } else if (/-x64\.dmg$/.test(name)) {
        assets.macosIntel = url;
      } else if (/-linux-amd64\.deb$/.test(name)) {
        assets.linux = url;
        if (asset.size) sizes.linux = formatSize(asset.size);
      } else if (/-linux-x86_64\.rpm$/.test(name)) {
        assets.linuxRpm = url;
      } else if (/-linux-x64\.tar\.gz$/.test(name)) {
        assets.linuxTar = url;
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
    if (data.kotlin && data.kotlin.tag) applyRelease('kotlin', data.kotlin);
    updatePageMeta(data);
    return data;
  };

  const refreshUi = () => {
    window.FoliaUI?.refresh();
    window.FoliaSite?.refreshArchive?.();
  };

  const load = async () => {
    if ((window.location.protocol === 'file:' || new URLSearchParams(location.search).has('preview')) && !window.__FOLIA_FORCE_LIVE__) {
      setStatus('使用内置版本快照', 'is-fallback');
      return;
    }

    let snapshot = null;
    try {
      snapshot = await loadSnapshot();
      refreshUi();
      setStatus(`正在直接检测 GitHub 最新版 快照 v${D.latest.main}`, 'is-loading');
    } catch {
      setStatus('正在直接检测 GitHub 最新版…', 'is-loading');
    }

    const results = await Promise.allSettled([fetchLatest('main'), fetchLatest('lite'), fetchLatest('winlite'), fetchLatest('kotlin')]);
    let liveCount = 0;
    let mainDate = snapshot?.main?.date || D.mainVersions[0].date;
    results.forEach((result, index) => {
      if (result.status !== 'fulfilled') return;
      const channel = ['main', 'lite', 'winlite', 'kotlin'][index];
      const rel = result.value;
      if (!rel?.tag) return;
      liveCount += 1;
      applyRelease(channel, rel);
      if (channel === 'main') mainDate = rel.date || mainDate;
    });

    refreshUi();
    updatePageMeta({ main: { date: mainDate }, generatedAt: new Date().toISOString(), live: liveCount > 0 });

    if (liveCount > 0) {
      setStatus(`已直接检测 GitHub 最新版 Folia v${D.latest.main} / Lite v${D.latest.lite}`, 'is-live');
    } else if (snapshot) {
      setStatus(`GitHub 直连检测失败，使用版本快照 Lite v${D.latest.lite}`, 'is-fallback');
    } else {
      setStatus(`使用内置版本快照 Folia v${D.latest.main} / Lite v${D.latest.lite}`, 'is-fallback');
    }
  };

  window.FoliaLiveReady = load();
})();
