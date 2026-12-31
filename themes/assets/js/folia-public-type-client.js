
(() => {
  if (customElements.get('folia-kinetics')) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  class Kinetics extends HTMLElement {
    connectedCallback() {
      if (!this.sets) {
        this.sets = JSON.parse(this.dataset.sets);
        this.current = this.dataset.kind + '/' + this.dataset.index;
        this.pane = this.lastElementChild;
        // A scene copied during a reveal has no live animation to complete.
        if (this.children.length > 1) {
          this.replaceChildren(this.pane);
          const item = this.sets[this.dataset.kind][this.dataset.index];
          if (item) this.print(this.pane, item);
        }
      }
      this.hold(Boolean(this.held));
    }

    disconnectedCallback() {
      this.motion?.forEach(anim => anim.pause());
    }

    hold(value) {
      this.held = Boolean(value);
      if (this.held || !this.isConnected) {
        this.motion?.forEach(anim => anim.pause());
      } else {
        this.motion?.forEach(anim => anim.play());
        this.present();
      }
    }

    selectWord(index, kind = this.dataset.kind) {
      if (!this.sets || (kind !== 'dark' && kind !== 'light')) return;
      const list = this.sets[kind];
      const n = Number.isInteger(index) ? Math.max(0, Math.min(index, list.length - 1)) : 0;
      this.dataset.kind = kind;
      this.dataset.index = String(n);
      this.present();
    }

    print(pane, [word,color,size]) {
      pane.style.setProperty('--font-size',size + 'cqi');
      pane.style.setProperty('--word-ink',color || 'currentColor');
      pane.firstElementChild.textContent = word;
      pane.lastElementChild.textContent = color;
    }

    // One seam at a time. Repeated pointer or keyboard selections share the
    // same destination, so no stale word starts after the most recent input.
    present() {
      if (!this.sets || this.held || this.motion || !this.isConnected) return;
      const {kind,index} = this.dataset;
      const target = kind + '/' + index;
      if (this.current === target) return;
      const before = this.pane;
      const after = before.cloneNode(true);
      this.print(after, this.sets[kind][index] || ['没有高亮词','',4.25]);
      const finish = () => {
        this.replaceChildren(after);
        this.current = target;
        this.pane = after;
        this.motion = null;
        this.present();
      };
      if (reduced.matches || !this.getClientRects().length) return finish();

      const direction = Number(index) < Number(this.current.split('/')[1]) ? -1 : 1;
      const full = 'inset(0% 0% 0% 0%)';
      const up = 'inset(0% 0% 100% 0%)';
      const down = 'inset(100% 0% 0% 0%)';
      const timing = {duration:315, easing:'cubic-bezier(.2,.76,.17,1)'};
      before.setAttribute('aria-hidden','true');
      this.append(after);
      // Move only the type. The two masks share one coordinate system.
      this.motion = [
        before.animate({clipPath:[full, direction>0 ? up : down]},timing),
        after.animate({clipPath:[direction>0 ? down : up,full]},timing),
        before.firstElementChild.animate({transform:['translateY(0)','translateY('+(-14*direction)+'%)']},timing),
        after.firstElementChild.animate({transform:['translateY('+(14*direction)+'%)','translateY(0)']},timing),
      ];
      Promise.allSettled(this.motion.map(anim=>anim.finished)).then(finish);
    }
  }
  customElements.define('folia-kinetics', Kinetics);

})();
