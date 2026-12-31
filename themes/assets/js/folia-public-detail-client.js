
(() => {
  'use strict';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const animations=new WeakMap();
  const activeWords=new WeakMap();
  const initialized=new WeakSet();
  const send=(el,name,detail)=>el.dispatchEvent(new CustomEvent(name,{bubbles:true,detail}));

  // A second click starts from the height on screen, including mid-reversal.
  function resize(el,from,to) {
    animations.get(el)?.cancel();
    animations.delete(el);
    if (reduced.matches || !el.animate || Math.abs(from-to)<.5) return;
    const tween=el.animate({height:[from+'px',to+'px']},
      {duration:430,easing:'cubic-bezier(.18,.78,.18,1)'});
    animations.set(el,tween);
    tween.onfinish=()=>{
      if (animations.get(el)!==tween) return;
      animations.delete(el);
    };
  }

  function select(detail,kind,initial=false) {
    const box=detail.querySelector('.scheme-window');
    if (!box || !initial && kind===detail.dataset.palette) return;
    const pages=Array.from(box.querySelectorAll('.scheme-panel'));
    const target=pages.find(page=>page.dataset.kind===kind) || pages[0];
    if (!target) return;
    const current=box.getBoundingClientRect().height;
    kind=target.dataset.kind;
    activeWords.delete(detail);
    detail.dataset.palette=kind;
    pages.forEach(page=>{page.inert=page!==target});
    detail.querySelectorAll('[data-scheme]').forEach(button=>{
      button.setAttribute('aria-pressed',String(button.dataset.scheme===kind));
    });
    if (!initial) resize(box,current,target.offsetHeight);
    box.setAttribute('data-live','');
    send(detail,'folia:palette',{kind});
  }
  function initialize() {
    const detail=document.querySelector('#reader .detail');
    if (!detail || initialized.has(detail)) return;
    initialized.add(detail);
    select(detail,detail.dataset.palette || document.documentElement.dataset.theme || 'dark',true);
  }
  document.addEventListener('folia:detail',initialize);
  initialize();

  document.addEventListener('click',event=>{
    const button=event.target.closest('.notes [data-scheme]');
    if (button) select(button.closest('.detail'),button.dataset.scheme);
  });

  function highlight(detail,button) {
    if (!detail || button===activeWords.get(detail)) return;
    if (!button && !activeWords.has(detail)) return;
    if (button) activeWords.set(detail,button);
    else activeWords.delete(detail);
    if (button) send(detail,'folia:word',{index:Number(button.dataset.wordIndex)});
  }
  // Moving from a button to its text, or directly to a neighbour, must not
  // insert an intervening reset frame.
  for (const type of ['pointerover','focusin','pointerout','focusout']) {
    document.addEventListener(type,e=>{
      const button=e.target.closest('.notes .mark-word');
      if (!button || button.closest('[inert]')) return;
      const detail=button.closest('.detail');
      if (type==='focusin' || type==='pointerover') highlight(detail,button);
      else {
        const next=e.relatedTarget?.closest?.('.notes .mark-word');
        if (next && next.closest('.detail')===detail) return;
        if (activeWords.get(detail)===button) highlight(detail,null);
      }
    });
  }
})();
