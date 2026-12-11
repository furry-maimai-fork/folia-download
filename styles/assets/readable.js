/* Keep every piece of Folia UI text at 15px or larger, including dynamically
 * rendered mod cards, group messages and embed toolbar items. */
(() => {
  const MIN = 15;
  const SKIP = new Set(['SCRIPT', 'STYLE', 'LINK', 'META', 'HEAD', 'TITLE']);
  let scheduled = false;

  const bump = (el) => {
    if (!(el instanceof HTMLElement) || SKIP.has(el.tagName)) return;
    // SVG icons have their own width/height; font-size is irrelevant there.
    if (el.closest('svg')) return;
    const size = parseFloat(getComputedStyle(el).fontSize);
    if (Number.isFinite(size) && size < MIN) el.style.fontSize = `${MIN}px`;
  };

  const scan = (root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
    let node = walker.currentNode;
    while (node) {
      bump(node);
      node = walker.nextNode();
    }
    // TreeWalker starts at root; bump it explicitly when it is an element.
    if (root instanceof HTMLElement) bump(root);
  };

  const schedule = (root = document.body) => {
    if (!root || scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(() => {
      scheduled = false;
      scan(root);
    });
  };

  const start = () => {
    schedule(document.body);
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        record.addedNodes.forEach(node => {
          if (node instanceof HTMLElement) schedule(node);
        });
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();
