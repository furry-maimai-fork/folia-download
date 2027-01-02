/* Shared download interactions: OS detection, channel/platform/version pickers. */
(() => {
  const D = window.FOLIA;
  if (!D) return;

  const detectOS = () => {
    const ua = navigator.userAgent || '';
    const platform = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
    if (/HarmonyOS|OpenHarmony/i.test(ua)) return 'harmony';
    if (/Android/i.test(ua)) return 'android';
    if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
    if (/Mac/i.test(platform) || /Macintosh|Mac OS X/i.test(ua)) return 'macos';
    if (/Linux/i.test(platform) || /Linux/i.test(ua)) return 'linux';
    return 'windows';
  };

  const os = detectOS();
  const osCopy = {
    windows: { short: 'Windows', label: 'Windows x64', matched: '已识别 Windows 64 位' },
    macos: { short: 'macOS', label: 'macOS arm64', matched: '已识别 macOS' },
    linux: { short: 'Linux', label: 'Linux amd64', matched: '已识别 Linux' },
    android: { short: 'Android', label: 'Android', matched: '已识别 Android' },
    ios: { short: 'iOS', label: 'iOS', matched: '已识别 iOS' },
    harmony: { short: 'HarmonyOS', label: 'HarmonyOS', matched: '已识别 HarmonyOS' },
  };

  const osCode = {
    windows: 'WINDOWS_X64', macos: 'MACOS_ARM64', linux: 'LINUX_AMD64',
    android: 'ANDROID_APK', ios: 'IOS', harmony: 'HARMONYOS',
  };

  document.querySelectorAll('[data-os-code]').forEach((el) => { el.textContent = osCode[os]; });
  document.querySelectorAll('[data-os-label]').forEach((el) => { el.textContent = osCopy[os].label; });
  document.querySelectorAll('[data-os-short]').forEach((el) => { el.textContent = osCopy[os].short; });
  document.querySelectorAll('[data-os-matched]').forEach((el) => { el.textContent = osCopy[os].matched; });

  const initialChannel = os === 'android' ? 'lite' : 'main';
  const initialPlatform = os === 'android' ? 'android' : (D.platformMeta[os] ? os : 'windows');
  const channelDefaultPlatform = (channel) => {
    if (channel === 'lite' || channel === 'kotlin') return 'android';
    if (channel === 'winlite') return 'windows';
    // The main channel now carries the experimental iOS IPA as well, but must
    // never inherit the Android Lite APK platform or an unavailable platform.
    if (os === 'android' || os === 'harmony') return 'windows';
    return D.platformMeta[os] && D.platformMeta[os].available !== false ? os : 'windows';
  };
  const instances = [];
  // Keep the selector short: newest five per channel, including the current release.
  const versionListFor = (channel) => (channel === 'lite'
    ? D.liteVersions
    : channel === 'winlite'
      ? (D.winLiteVersions || [])
      : channel === 'kotlin'
        ? (D.kotlinVersions || [])
        : D.mainVersions).slice(0, 5);

  const updateCta = () => {
    const link = document.querySelector('[data-cta-download]');
    if (!link) return;
    const label = document.querySelector('[data-cta-label]');
    const note = document.querySelector('[data-cta-note]');
    const unavailable = os === 'harmony';
    if (unavailable) {
      link.href = 'https://www.bilibili.com/toy/foila';
      link.classList.remove('is-unavailable');
      link.removeAttribute('download');
      link.setAttribute('aria-disabled', 'false');
      delete link.dataset.dlmBypass;
      if (label) label.textContent = '在线体验 Folia';
      if (note) note.textContent = '该平台暂无安装包，可直接在线使用 AGPL-3.0';
      return;
    }
    const channel = os === 'android' ? 'lite' : 'main';
    const platform = os === 'android' ? 'android' : os;
    const meta = D.platformMeta[platform] || D.platformMeta.windows;
    const name = channel === 'lite' ? 'Folia Lite' : 'Folia';
    const size = channel === 'lite' ? D.sizes.android : (D.sizes[platform] || D.limits.main);
    const version = platform === 'ios' ? D.latest.ios : D.latest[channel];
    link.href = D.fileFor(channel, platform, version);
    link.classList.remove('is-unavailable');
    link.setAttribute('download', '');
    link.setAttribute('aria-disabled', 'false');
    delete link.dataset.dlmBypass;
    if (label) label.textContent = `下载 ${name} ${version}`;
    if (note) {
      note.textContent = platform === 'ios'
        ? `iOS 未签名实验包 ${size} 需自行签名`
        : `${meta.label} 安装包 ${size} AGPL-3.0`;
    }
  };

  document.querySelectorAll('[data-dl-widget]').forEach((root) => {
    const state = {
      channel: initialChannel,
      platform: initialPlatform,
      version: null,
      autoVersion: true,
    };
    const versions = () => versionListFor(state.channel);
    const versionData = (v) => versions().find((x) => x.v === v) || versions()[0];
    state.version = versions()[0].v;

    const q = (sel) => root.querySelector(sel);
    const qa = (sel) => Array.from(root.querySelectorAll(sel));
    const menu = q('[data-version-menu]');
    const toggle = q('[data-version-toggle]');

    const closeMenu = () => {
      if (!menu) return;
      menu.classList.remove('is-open');
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
      if (menu.contains(document.activeElement)) toggle.focus({preventScroll:true});
      menu.inert=true;
      root.classList.remove('menu-open');
    };

    const setActive = (els, active) => {
      els.forEach((el) => {
        const on = el.dataset.channel === active || el.dataset.platform === active || el.dataset.version === active;
        el.classList.toggle('is-active', on);
        if (on) el.setAttribute('aria-current', 'true');
        else el.removeAttribute('aria-current');
      });
    };

    const renderMenus = () => {
      qa('[data-version-group]').forEach((group) => {
        const channel = group.dataset.versionGroup;
        const list = versionListFor(channel);
        const head = channel === 'lite'
          ? '安卓Lite版最近版本'
          : channel === 'winlite'
            ? 'Win Lite版最近版本'
            : channel === 'kotlin'
              ? '安卓KT版最近版本'
              : '桌面版最近版本';
        group.innerHTML = `<div class="ver-head">${head}</div>` + list.map((vd) => {
          const latest = vd.v === D.latest[channel];
          const active = vd.v === state.version;
          return `<button type="button" class="ver-item${active ? ' is-active' : ''}" data-version="${vd.v}">
            <b>v${vd.v}</b><span>${latest ? '最新 ' : ''}${vd.date}</span>
          </button>`;
        }).join('');
        group.hidden = channel !== state.channel;
      });
    };

    const animatedFields=qa('.download-big > div, .field-label b, .console-release p, .console-note');
    const effects=new WeakMap();
    function transitionValue(node) {
      const previous=effects.get(node);
      const start = previous?.playState === 'running' ? getComputedStyle(node).transform : 'translateY(6px)';
      previous?.cancel();
      // The label and the download URL change together. Never flash an
      // empty label when several versions are selected in quick succession.
      const animation=node.animate({ transform: [start,'translateY(0)'] },
        {duration:342,easing:window.FoliaMotion.ease});
      effects.set(node,animation);
    }
    const updateSelection = (animate) => {
      const former=animate?animatedFields.map(n=>n.textContent):null;
      const meta = D.platformMeta[state.platform] || D.platformMeta.windows;
      const vd = versionData(state.version);
      const shownVersion = state.platform === 'ios' ? D.latest.ios : state.version;
      const isLite = state.channel === 'lite';
      const isWinLite = state.channel === 'winlite';
      const isKotlin = state.channel === 'kotlin';
      const branchRow = q('[data-lite-branch-row]');
      if (branchRow) {
        const closed = !isLite || state.version !== D.latest.lite;
        branchRow.inert = closed;
        branchRow.setAttribute('aria-hidden', String(closed));
      }
      const unavailable = meta.available === false;
      const name = isKotlin ? 'Folia Kotlin' : isLite ? 'Folia Lite' : isWinLite ? 'Folia Lite Windows' : 'Folia';
      const geckoBranch = isLite && window.__FOLIA_LITE_BRANCH === 'gecko' && state.version === D.latest.lite;
      const geckoUrl = D.assets?.lite?.gecko
        || `https://github.com/furry-maimai-fork/folia-lite/releases/download/v${state.version}/Folia-Lite-Gecko-${state.version}-arm64.apk`;
      const url = unavailable
        ? '#download'
        : geckoBranch
          ? geckoUrl
          : D.fileFor(state.channel, state.platform, shownVersion);
      const fileLabel = unavailable ? '暂无安装包' : (isLite || isKotlin ? 'APK 安装包' : isWinLite ? '单文件安装包 .exe' : meta.file);
      const latestSize = geckoBranch
        ? (D.sizes?.gecko || '196.9 MB')
        : isKotlin
          ? (D.sizes.kotlin || D.limits.kotlin)
          : isLite
            ? D.sizes.android
            : isWinLite
              ? (D.sizes.winlite || D.limits.winlite)
              : (D.sizes[state.platform] || D.limits.main);
      const atLatest = state.platform === 'ios' || state.version === D.latest[state.channel];
      const size = unavailable ? '—' : (atLatest ? latestSize : (vd.size || '—'));
      // 版本选择器切到旧版本时要用那个版本自己的下载量；没有记录就留空，别把最新版的数当成它的。
      const versionDownloads = D.downloadsByVersion?.[state.channel]?.[state.version];
      const latestDownloads = D.downloads?.[state.channel] || D.downloads?.main;
      const picked = versionDownloads || (state.version === D.latest[state.channel] ? latestDownloads : undefined);
      const downloadCount = isLite || isKotlin
        ? (geckoBranch ? picked?.gecko : picked?.android)
        : picked?.[state.platform];
      const title = unavailable ? `${meta.label} 暂无发行版` : `${name} ${shownVersion}`;
      const label = unavailable ? `${meta.label} 暂无发行版` : `下载 ${name} ${shownVersion}`;
      const detail = unavailable ? '暂无发行版' : meta.detail;

      // 仓库 / 更新日志 / 反馈 / 协议跟着当前选中的版本走：切到精简版或旧版本后，
      // 页面上的这些入口不能再指向电脑版仓库。
      const repo = state.platform === 'ios'
        ? D.iosRepo
        : isKotlin ? D.kotlinRepo : isLite ? D.liteRepo : isWinLite ? D.winLiteRepo : D.mainRepo;
      const changelogUrl = unavailable
        ? `${repo}/releases`
        : state.platform === 'ios'
          ? `${repo}/releases`
          : `${repo}/releases/tag/v${state.version}`;
      document.querySelectorAll('[data-repo-link]').forEach((a) => { a.href = repo; });
      document.querySelectorAll('[data-changelog-link]').forEach((a) => { a.href = changelogUrl; });
      document.querySelectorAll('[data-issues-link]').forEach((a) => { a.href = `${repo}/issues`; });
      document.querySelectorAll('[data-license-link]').forEach((a) => { a.href = `${repo}/blob/main/LICENSE`; });

      qa('[data-download]').forEach((a) => {
        a.href = url;
        a.classList.toggle('is-unavailable', unavailable);
        a.setAttribute('aria-disabled', String(unavailable));
        if (unavailable) {
          a.removeAttribute('download');
          a.setAttribute('tabindex', '-1');
          delete a.dataset.dlmBypass;
        } else {
          a.setAttribute('download', '');
          a.removeAttribute('tabindex');
          // Every package, including the experimental IPA, goes through the
          // shared mirror-latency/download manager.
          delete a.dataset.dlmBypass;
        }
      });
      qa('[data-dl-title]').forEach((el) => { el.textContent = title; });
      qa('[data-dl-label]').forEach((el) => { el.textContent = label; });
      qa('[data-dl-name]').forEach((el) => { el.textContent = name; });
      qa('[data-dl-version]').forEach((el) => { el.textContent = shownVersion; });
      qa('[data-dl-file]').forEach((el) => { el.textContent = fileLabel; });
      qa('[data-dl-size]').forEach((el) => { el.textContent = size; });
      qa('[data-download-count]').forEach((el) => {
        el.textContent = typeof downloadCount === 'number'
          ? `累计下载 ${new Intl.NumberFormat('zh-CN').format(downloadCount)} 次`
          : '';
      });
      qa('[data-dl-platform]').forEach((el) => { el.textContent = detail; });
      qa('[data-sha-note]').forEach((el) => { el.textContent = unavailable ? '暂无安装包' : '校验码请去 GitHub 查看'; });
      qa('[data-dl-os]').forEach((el) => { el.textContent = (isLite || isKotlin) && !unavailable ? 'Android 安装包' : isWinLite && !unavailable ? 'Windows 单文件安装程序 EXE' : detail; });
      qa('[data-dl-channel]').forEach((el) => {
        el.textContent = isKotlin
          ? '安卓KT版'
          : isLite ? '安卓Lite版' : isWinLite ? 'Win Lite版' : (state.platform === 'ios' ? 'iOS 实验包' : 'PC版版');
      });
      qa('[data-latest-note]').forEach((el) => {
        el.textContent = (atLatest ? '最新 ' : '') + shownVersion + ' (' + vd.date + ')';
      });
      qa('[data-release-version]').forEach((el) => { el.textContent = unavailable ? '暂无' : `v${shownVersion}`; });
      qa('[data-release-note]').forEach((el) => {
        el.textContent = unavailable ? '该平台暂无发行版，可以先在线体验，或选择其他平台。' : vd.note;
      });
      qa('[data-version-btn]').forEach((el) => { el.textContent = `v${shownVersion}`; });
      qa('[data-version-current]').forEach((el) => { el.textContent = `v${shownVersion}`; });
      qa('[data-unavailable]').forEach((el) => { el.hidden = !unavailable; });
      qa('[data-release]').forEach((el) => { el.hidden = unavailable; });
      qa('[data-unavailable-platform]').forEach((el) => { el.textContent = meta.label; });

      if (toggle) toggle.disabled = state.platform === 'ios' || unavailable;
      // Leave the former rows intact while the menu is folding shut.
      if (menu?.classList.contains('is-open')) renderMenus();
      setActive(qa('[data-channel-btn]'), state.channel);
      setActive(qa('[data-platform-btn]'), (isLite || isKotlin) ? 'android' : state.platform);

      const windowsSmall = q('[data-platform-btn][data-platform="windows"] small');
      if (windowsSmall) windowsSmall.textContent = 'EXE';
      qa('[data-platform-btn]').forEach((el) => {
        const p = el.dataset.platform;
        const disabled = (isLite || isKotlin) ? p !== 'android' : isWinLite ? p !== 'windows' : false;
        el.classList.toggle('is-disabled', disabled);
        el.setAttribute('aria-disabled', disabled ? 'true' : 'false');
        el.disabled = disabled;
      });
      if (root.dataset.lockchannel !== 'true') {
        qa('[data-channel-btn]').forEach((el) => { el.disabled = false; el.setAttribute('aria-selected',el.dataset.channel===state.channel); });
      }
      if (animate) {
        animatedFields.forEach((node,i)=>{
          if (former[i] && node.textContent!==former[i] && node.getClientRects().length) transitionValue(node);
        });
      }
    };

    const render = () => {
      const rect = root.getBoundingClientRect();
      const animate = !!toggle && !window.FoliaMotion.reduced.matches && rect.top < innerHeight && rect.bottom > 0;
      if (!animate) return updateSelection(false);
      const { fitHeight } = window.FoliaMotion;
      fitHeight(q('.console-main'), () => fitHeight(q('.release-details'), () => updateSelection(true)));
    };

    qa('[data-channel-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.channel = btn.dataset.channel;
        state.version = D.latest[state.channel];
        state.platform = channelDefaultPlatform(state.channel);
        state.autoVersion = true;
        closeMenu();
        render();
      });
    });

    qa('[data-platform-btn]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const p = btn.dataset.platform;
        if ((state.channel === 'lite' || state.channel === 'kotlin') && p !== 'android') return;
        if (state.channel === 'winlite' && p !== 'windows') return;
        if (p === 'ios' && window.FoliaIosWarning?.ask) {
          const accepted = await window.FoliaIosWarning.ask('select');
          if (!accepted) return;
          window.FoliaIosWarning.approve?.();
        }
        state.platform = p;
        state.channel = p === 'android'
          ? (state.channel === 'kotlin' ? 'kotlin' : 'lite')
          : (state.channel === 'winlite' && p === 'windows' ? 'winlite' : 'main');
        state.version = D.latest[state.channel];
        state.autoVersion = true;
        closeMenu();
        render();
      });
    });

    if (menu) {
      menu.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-version]');
        if (!btn) return;
        e.preventDefault();
        state.version = btn.dataset.version;
        state.autoVersion = state.version === D.latest[state.channel];
        closeMenu();
        render();
      });
    }

    if (toggle && menu) {
      menu.inert=true;
      const menuItems=()=>qa('[data-version-group]:not([hidden]) .ver-item');
      menu.addEventListener('keydown',e=>{
        if (!['ArrowUp','ArrowDown','Home','End'].includes(e.key)) return;
        e.preventDefault();
        const choices=menuItems(), idx=choices.indexOf(document.activeElement);
        if (!choices.length) return;
        const next=e.key==='Home'?0:e.key==='End'?choices.length-1:
          (idx+(e.key==='ArrowUp'?-1:1)+choices.length)%choices.length;
        choices[next].focus();
      });
      toggle.addEventListener('keydown',e=>{
        if (e.key!=='ArrowDown' && e.key!=='ArrowUp') return;
        e.preventDefault();
        if (!menu.classList.contains('is-open')) toggle.click();
        const items=menuItems();
        (items.find(t=>t.classList.contains('is-active'))||items[0])?.focus();
      });
      toggle.addEventListener('click', (e) => {
        e.stopPropagation();
        const open = !menu.classList.contains('is-open');
        if (open) {
          renderMenus();
          const r=toggle.getBoundingClientRect();
          const up=innerHeight-r.bottom<225 && r.top>300;
          menu.classList.toggle('up',up);
          menu.style.maxHeight=Math.min(342,Math.max(150,up?r.top-92:innerHeight-r.bottom-20))+'px';
          menu.scrollTop=0;
        }
        menu.inert=!open;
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
    instances.push({ state, render });
  });

  updateCta();

  window.FoliaUI = {
    refresh() {
      instances.forEach(({ state, render }) => {
        if (state.autoVersion) state.version = D.latest[state.channel];
        render();
      });
      updateCta();
    },
  };

  const year = document.querySelectorAll('[data-year]');
  year.forEach((el) => { el.textContent = new Date().getFullYear(); });
})();
