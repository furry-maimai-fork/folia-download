/* Shared, style-agnostic download interactions. */
(() => {
  const D = window.FOLIA;
  if (!D) return;

  const detectOS = () => {
    const ua = navigator.userAgent || '';
    const platform = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
    if (/Android/i.test(ua)) return 'android';
    if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
    if (/Mac/i.test(platform) || /Macintosh|Mac OS X/i.test(ua)) return 'macos';
    if (/Linux/i.test(platform) || /Linux/i.test(ua)) return 'linux';
    return 'windows';
  };

  const os = detectOS();
  const osCopy = {
    windows: { short: 'Windows', label: 'Windows · x64', matched: '已识别 Windows 64 位' },
    macos: { short: 'macOS', label: 'macOS · arm64', matched: '已识别 macOS' },
    linux: { short: 'Linux', label: 'Linux · amd64', matched: '已识别 Linux' },
    android: { short: 'Android', label: 'Android', matched: '已识别 Android' },
    ios: { short: 'iOS', label: 'iOS', matched: '已识别 iOS' },
  };

  const osCode = { windows: 'WINDOWS_X64', macos: 'MACOS_ARM64', linux: 'LINUX_AMD64', android: 'ANDROID_APK', ios: 'IOS' };
  document.querySelectorAll('[data-os-code]').forEach((el) => { el.textContent = osCode[os]; });
  document.querySelectorAll('[data-os-label]').forEach((el) => { el.textContent = osCopy[os].label; });
  document.querySelectorAll('[data-os-short]').forEach((el) => { el.textContent = osCopy[os].short; });
  document.querySelectorAll('[data-os-matched]').forEach((el) => { el.textContent = osCopy[os].matched; });

  const fmt = (bytes) => bytes;
  const channelDefaultPlatform = (channel) => (channel === 'lite' ? 'android' : os);

  document.querySelectorAll('[data-dl-widget]').forEach((root) => {
    const state = {
      channel: os === 'android' ? 'lite' : 'main',
      platform: os === 'android' ? 'android' : (os === 'ios' ? 'macos' : os),
      version: null,
    };
    const versions = () => (state.channel === 'lite' ? D.liteVersions : D.mainVersions);
    const versionData = (v) => versions().find((x) => x.v === v) || versions()[0];
    state.version = versions()[0].v;

    const q = (sel) => root.querySelector(sel);
    const qa = (sel) => Array.from(root.querySelectorAll(sel));

    const setActive = (els, active) => {
      els.forEach((el) => {
        const on = el.dataset.channel === active || el.dataset.platform === active || el.dataset.version === active;
        el.classList.toggle('is-active', on);
        if (on) el.setAttribute('aria-current', 'true');
        else el.removeAttribute('aria-current');
      });
    };

    const render = () => {
      const meta = D.platformMeta[state.platform] || D.platformMeta.windows;
      const vd = versionData(state.version);
      const isLite = state.channel === 'lite';
      const name = isLite ? 'Folia Lite' : 'Folia';
      const url = D.fileFor(state.channel, state.platform, state.version);
      const fileLabel = isLite ? 'APK 安装包' : meta.file;
      const latestSize = isLite ? D.sizes.android : (D.sizes[state.platform] || D.limits.main);
      const size = state.version === D.latest[state.channel] ? latestSize : (vd.size || '—');

      qa('[data-download]').forEach((a) => {
        a.href = url;
        a.setAttribute('download', '');
      });
      qa('[data-dl-title]').forEach((el) => { el.textContent = `${name} ${state.version}`; });
      qa('[data-dl-name]').forEach((el) => { el.textContent = name; });
      qa('[data-dl-version]').forEach((el) => { el.textContent = state.version; });
      qa('[data-dl-file]').forEach((el) => { el.textContent = fileLabel; });
      qa('[data-dl-size]').forEach((el) => { el.textContent = size; });
      qa('[data-dl-platform]').forEach((el) => { el.textContent = meta.detail; });
      qa('[data-dl-os]').forEach((el) => { el.textContent = isLite ? 'Android 安装包' : meta.detail; });
      qa('[data-dl-channel]').forEach((el) => { el.textContent = isLite ? '安卓精简版' : '桌面完整版'; });
      qa('[data-latest-note]').forEach((el) => { el.textContent = `最新 ${state.version} · ${vd.date}`; });
      qa('[data-release-version]').forEach((el) => { el.textContent = `v${state.version}`; });
      qa('[data-release-note]').forEach((el) => { el.textContent = vd.note; });
      qa('[data-version-btn]').forEach((el) => { el.textContent = `v${state.version}`; });
      qa('[data-version-current]').forEach((el) => { el.textContent = `v${state.version}`; });

      setActive(qa('[data-channel-btn]'), state.channel);
      setActive(qa('[data-platform-btn]'), state.channel === 'lite' ? 'android' : state.platform);
      setActive(qa('[data-version]'), state.version);
      qa('[data-version-group]').forEach((group) => {
        group.hidden = group.dataset.versionGroup !== state.channel;
      });

      qa('[data-platform-btn]').forEach((el) => {
        const p = el.dataset.platform;
        const disabled = isLite && p !== 'android';
        el.classList.toggle('is-disabled', disabled);
        el.setAttribute('aria-disabled', disabled ? 'true' : 'false');
      });
      if (root.dataset.lockchannel !== 'true') {
        qa('[data-channel-btn]').forEach((el) => { el.disabled = false; });
      }
    };

    qa('[data-channel-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.channel = btn.dataset.channel;
        state.version = versions()[0].v;
        state.platform = channelDefaultPlatform(state.channel);
        if (state.channel === 'lite') state.platform = 'android';
        closeMenu();
        render();
      });
    });

    qa('[data-platform-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.channel === 'lite' && btn.dataset.platform !== 'android') return;
        state.platform = btn.dataset.platform;
        if (state.platform === 'android') {
          state.channel = 'lite';
          state.version = D.liteVersions[0].v;
        } else if (state.channel === 'lite') {
          state.channel = 'main';
          state.version = D.mainVersions[0].v;
        }
        closeMenu();
        render();
      });
    });

    qa('[data-version]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        state.version = btn.dataset.version;
        closeMenu();
        render();
      });
    });

    const menu = q('[data-version-menu]');
    const toggle = q('[data-version-toggle]');
    const closeMenu = () => {
      if (!menu) return;
      menu.classList.remove('is-open');
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
      root.classList.remove('menu-open');
    };
    if (toggle && menu) {
      toggle.addEventListener('click', (e) => {
        e.stopPropagation();
        const open = !menu.classList.contains('is-open');
        menu.classList.toggle('is-open', open);
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        root.classList.toggle('menu-open', open);
      });
      document.addEventListener('click', (e) => {
        if (!menu.contains(e.target) && !toggle.contains(e.target)) closeMenu();
      });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
    }

    root.querySelectorAll('[data-more-platforms]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const row = q('[data-platform-row]');
        if (row) row.classList.toggle('is-open');
        btn.textContent = row && row.classList.contains('is-open') ? '收起平台' : '所有平台';
      });
    });

    render();
  });

  const year = document.querySelectorAll('[data-year]');
  year.forEach((el) => { el.textContent = new Date().getFullYear(); });
})();
