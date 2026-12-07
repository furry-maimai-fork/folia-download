/* QQ community group picker + clipboard. */
(() => {
  const modal = document.querySelector('[data-group-modal]');
  const fab = document.querySelector('.group-fab');
  if (!modal) return;

  if (fab) {
    const toggleFab = () => {
      fab.classList.toggle('is-visible', window.scrollY > 420);
    };
    toggleFab();
    window.addEventListener('scroll', toggleFab, { passive: true });
  }

  const items = Array.from(modal.querySelectorAll('.group-item'));
  const copyBtn = modal.querySelector('[data-group-copy]');
  const selectedLabel = modal.querySelector('[data-group-selected]');
  const selectedHint = modal.querySelector('[data-group-hint]');
  const toast = modal.querySelector('[data-group-toast]');
  const dialog = modal.querySelector('.group-dialog');
  let selected = items.find((item) => item.classList.contains('is-selected')) || items[0];
  let lastFocus = null;
  let toastTimer = 0;

  const select = (item) => {
    selected = item;
    items.forEach((el) => {
      const on = el === item;
      el.classList.toggle('is-selected', on);
      el.setAttribute('aria-selected', String(on));
    });
    if (selectedLabel) selectedLabel.textContent = item.dataset.groupLabel;
    if (selectedHint) selectedHint.textContent = `群号 ${item.dataset.group} · 在 QQ 中搜索添加`;
  };

  const open = () => {
    lastFocus = document.activeElement;
    select(selected);
    document.body.classList.add('group-open');
    modal.setAttribute('aria-hidden', 'false');
    window.setTimeout(() => selected?.focus(), 40);
  };

  const close = () => {
    document.body.classList.remove('group-open');
    modal.setAttribute('aria-hidden', 'true');
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  };

  const showToast = (text) => {
    if (!toast) return;
    toast.textContent = text;
    toast.classList.add('is-on');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('is-on'), 2600);
  };

  const copyText = async (text) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (error) {
      // Fall through to the selection-based fallback.
    }
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.left = '-9999px';
    area.style.top = '0';
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (error) { ok = false; }
    area.remove();
    return ok;
  };

  document.addEventListener('click', (event) => {
    if (event.target.closest('[data-group-open]')) {
      event.preventDefault();
      open();
      return;
    }
    if (event.target.closest('[data-group-close]')) {
      event.preventDefault();
      close();
    }
  });

  items.forEach((item) => {
    item.addEventListener('click', () => select(item));
  });

  copyBtn?.addEventListener('click', async () => {
    if (!selected) return;
    const number = selected.dataset.group;
    const ok = await copyText(number);
    showToast(ok ? `已复制 ${number}，打开 QQ 粘贴添加` : `复制失败，请手动选择 ${number}`);
  });

  document.addEventListener('keydown', (event) => {
    if (!document.body.classList.contains('group-open')) return;
    if (event.key === 'Escape') {
      close();
      return;
    }
    if (event.key !== 'Tab' || !dialog) return;
    const focusable = Array.from(dialog.querySelectorAll('button, [href], [tabindex]:not([tabindex="-1"])')).filter((el) => !el.disabled);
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
})();
