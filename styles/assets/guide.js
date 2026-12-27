// One clock drives the recording, chapter indication and seek bar.
(() => {
  const video = document.querySelector('.recording');
  const chapters = document.querySelector('.chapters');
  const steps = [...chapters.querySelectorAll('button')];
  const controls = document.querySelector('.transport');
  const toggle = controls.querySelector('.toggle');
  const slider = controls.querySelector('input');
  const elapsed = controls.querySelector('[data-current]');
  const duration = controls.querySelector('[data-duration]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const embedded = window.parent !== window;
  const start = Number(new URLSearchParams(location.search).get('t'));
  const format = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  let tick = 0;
  let activeStep = -1;
  let scrubbing = false;
  let visible = true;
  let suspended = false;
  let initialized = false;
  let requested = !reduced.matches;
  let failed = false;

  function report() {
    if (embedded) parent.postMessage({ foliaGuideTime: video.currentTime, foliaGuideHeld: !requested }, '*');
  }
  function updateButton() {
    if (video.ended) toggle.dataset.state = 'ended';
    else if (!video.paused || (scrubbing && requested)) toggle.dataset.state = 'playing';
    else delete toggle.dataset.state;
    const label = video.ended ? '重新播放' : toggle.dataset.state ? '暂停演示' : '播放演示';
    toggle.setAttribute('aria-label', window.__siteI18n.translate(label));
  }
  function paint() {
    const t = scrubbing ? slider.valueAsNumber : video.currentTime;
    const length = Number(slider.max);
    if (!scrubbing) slider.value = t;
    slider.parentElement.style.setProperty('--played', Math.min(1, t / length));
    const text = format(t);
    if (text !== elapsed.textContent) elapsed.textContent = text;
    slider.setAttribute('aria-valuetext', text + ' / ' + format(length));
    const next = steps.findLastIndex(step => t >= Number(step.dataset.start));
    if (activeStep === next) return;
    steps[activeStep]?.removeAttribute('aria-current');
    steps[next]?.setAttribute('aria-current', 'step');
    activeStep = next;
  }
  function animate() {
    tick = 0;
    paint();
    if (!video.paused && !video.ended && !scrubbing && !document.hidden) tick = requestAnimationFrame(animate);
  }
  function sync() {
    if (!initialized || failed) return;
    if (!requested || document.hidden || !visible || suspended || scrubbing) {
      video.pause();
    } else if (video.paused) {
      video.play().catch(error => {
        if (error.name === 'AbortError') return;
        requested = false;
        updateButton();
      });
    }
  }
  function togglePlay() {
    requested = video.paused || video.ended;
    if (video.ended) video.currentTime = 0;
    sync();
    report();
  }
  function initialize() {
    if (initialized || !Number.isFinite(video.duration) || !video.duration) return;
    initialized = true;
    slider.max = video.duration;
    duration.textContent = format(video.duration);
    if (start > 0 && start < video.duration) video.currentTime = start;
    paint();
    sync();
  }
  function fallback() {
    if (failed) return;
    failed = true;
    cancelAnimationFrame(tick);
    // Keep the poster in place until the source animation is ready.
    const original = new Image();
    original.alt = video.getAttribute('aria-label');
    original.onload = () => video.replaceWith(original);
    original.src = 'styles/assets/qa-guide.webp';
    chapters.hidden = controls.hidden = true;
    document.querySelector('.alternative').hidden = false;
  }
  video.controls = false;
  video.muted = true;
  chapters.hidden = controls.hidden = false;
  video.addEventListener('error', fallback);
  video.addEventListener('loadedmetadata', initialize);
  video.addEventListener('play', updateButton);
  video.addEventListener('playing', () => {
    updateButton();
    if (!tick) animate();
  });
  video.addEventListener('pause', () => {
    cancelAnimationFrame(tick);
    tick = 0;
    paint();
    updateButton();
    report();
  });
  video.addEventListener('ended', () => {
    requested = false;
    updateButton();
    report();
  });
  video.addEventListener('timeupdate', report);
  video.addEventListener('seeked', () => { paint(); updateButton(); });
  video.addEventListener('click', togglePlay);
  toggle.addEventListener('click', togglePlay);
  steps.forEach(step => step.addEventListener('click', () => {
    video.currentTime = Number(step.dataset.start);
    requested = true;
    paint();
    sync();
  }));
  slider.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    scrubbing = true;
    slider.setPointerCapture(event.pointerId);
    sync();
  });
  slider.addEventListener('input', () => {
    video.currentTime = slider.valueAsNumber;
    paint();
  });
  slider.addEventListener('lostpointercapture', () => {
    scrubbing = false;
    if (video.currentTime >= video.duration) requested = false;
    sync();
  });
  slider.addEventListener('keydown', event => {
    if (!['ArrowRight', 'ArrowLeft'].includes(event.key)) return;
    event.preventDefault();
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    video.currentTime = Math.min(Number(slider.max), Math.max(0, video.currentTime + delta));
    paint();
  });
  document.addEventListener('keydown', event => {
    if (event.isComposing || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key === 'Escape' && embedded) parent.postMessage({ foliaGuide:'close', foliaGuideTime:video.currentTime, foliaGuideHeld:!requested }, '*');
    if (event.code === 'Space' && !event.target.closest('button, a')) {
      event.preventDefault();
      if (!event.repeat) togglePlay();
    }
  });
  window.addEventListener('message', event => {
    if (event.source !== parent || event.data?.foliaGuide !== 'suspend') return;
    suspended = true;
    sync();
  });
  document.addEventListener('folia:language', updateButton);
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(video);
  reduced.addEventListener('change', () => { if (reduced.matches) { requested = false; sync(); } });
  if (video.error) fallback();
  else if (video.readyState >= 1) initialize();
})();
