/* Experimental iOS warning: shown when iOS is picked or its IPA is opened. */
(() => {
  let modal = null;
  let acceptButton = null;
  let pending = null;
  let lastFocus = null;
  let approvedAt = 0;

  const ensure = () => {
    if (modal) return modal;
    modal = document.createElement('div');
    modal.className = 'ios-warning';
    modal.dataset.iosWarning = '';
    modal.hidden = true;
    modal.innerHTML = [
      '<div class="ios-warning-backdrop" data-ios-warning-cancel></div>',
      '<div class="ios-warning-dialog" role="alertdialog" aria-modal="true" aria-labelledby="iosWarningTitle" aria-describedby="iosWarningDesc">',
      '<div class="ios-warning-kicker">EXPERIMENTAL · iOS · UNSIGNED</div>',
      '<h2 id="iosWarningTitle">iOS 版是实验性安装包</h2>',
      '<p id="iosWarningDesc">iOS 版目前仍是实验性质：只覆盖前台基本播放、歌词动画与在线搜索 / 登录，功能和稳定性都不如桌面端。</p>',
      '<ul class="ios-warning-points">',
      '<li>安装包未签名，需自行使用 Apple ID 或证书签名；免费签名通常 7 天过期。</li>',
      '<li>仅支持 iOS 15 及以上、arm64 设备；模组窗口只展示歌词动画类目录，不能在 iOS 上安装或启用。</li>',
      '<li>遇到问题欢迎反馈；继续即表示已知晓这是实验版本。</li>',
      '</ul>',
      '<div class="ios-warning-actions">',
      '<button class="ios-warning-btn is-ghost" type="button" data-ios-warning-cancel>取消</button>',
      '<button class="ios-warning-btn is-primary" type="button" data-ios-warning-accept>我已知晓，继续</button>',
      '</div>',
      '</div>',
    ].join('');
    document.body.appendChild(modal);
    acceptButton = modal.querySelector('[data-ios-warning-accept]');
    modal.querySelectorAll('[data-ios-warning-cancel]').forEach((el) => {
      el.addEventListener('click', () => close(false));
    });
    acceptButton.addEventListener('click', () => close(true));
    return modal;
  };

  const close = (accepted) => {
    if (!modal || !pending) return;
    const resolve = pending;
    pending = null;
    modal.classList.remove('is-open');
    document.body.classList.remove('ios-warning-open');
    window.setTimeout(() => { if (!pending && modal) modal.hidden = true; }, 230);
    if (lastFocus instanceof HTMLElement) lastFocus.focus({ preventScroll: true });
    lastFocus = null;
    resolve(accepted);
  };

  const ask = () => new Promise((resolve) => {
    ensure();
    if (pending) {
      const previous = pending;
      pending = null;
      previous(false);
    }
    pending = resolve;
    lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    modal.hidden = false;
    document.body.classList.add('ios-warning-open');
    window.requestAnimationFrame(() => {
      if (!pending) return;
      modal.classList.add('is-open');
      acceptButton.focus({ preventScroll: true });
    });
  });

  // Picking iOS asks once; the download in that same selection should not
  // immediately ask the same question again. A later click always asks again.
  const approve = () => { approvedAt = Date.now(); };
  const consumeApproval = () => {
    if (Date.now() - approvedAt > 120000) return false;
    approvedAt = 0;
    return true;
  };

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && pending) {
      event.preventDefault();
      close(false);
    }
    if (event.key !== 'Tab' || !pending) return;
    const focusable = Array.from(modal.querySelectorAll('button')).filter((el) => !el.disabled);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  // Capture before download.js: the experimental IPA bypasses the accelerated
  // desktop download-manager modal, but never skips this warning.
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const anchor = event.target.closest('a[href]');
    if (!anchor) return;
    if (anchor.dataset.iosWarningApproved === 'true') {
      delete anchor.dataset.iosWarningApproved;
      return;
    }
    if (!/\/releases\/(?:latest\/)?download\/[^?#]*\.ipa(?:[?#]|$)/i.test(anchor.href)) return;
    if (consumeApproval()) {
      anchor.dataset.dlmBypass = 'true';
      return;
    }
    event.preventDefault();
    event.stopImmediatePropagation();
    void ask().then((accepted) => {
      if (!accepted) return;
      anchor.dataset.iosWarningApproved = 'true';
      anchor.dataset.dlmBypass = 'true';
      anchor.click();
      delete anchor.dataset.iosWarningApproved;
    });
  }, true);

  window.FoliaIosWarning = { ask, approve };
})();
