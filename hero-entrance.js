/* Homepage cover entrance, adapted from the Sands_Expo2 title light sweep. */
(() => {
  const hero = document.querySelector('.hero');
  if (!hero) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const titles = [...hero.querySelectorAll('.hero-lum')];
  const tint = '#E3C98F';
  const softEdge = 90;
  const duration = 1600;

  requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add('entered')));

  titles.forEach(element => {
    const text = element.textContent;
    const base = document.createElement('span');
    const sweep = document.createElement('span');
    base.className = 'hero-lum-base';
    sweep.className = 'hero-lum-sweep';
    sweep.setAttribute('aria-hidden', 'true');
    base.textContent = text;
    sweep.textContent = text;
    element.replaceChildren(base, sweep);
  });

  const finish = () => titles.forEach(element => element.classList.add('lit'));
  if (reduceMotion) {
    finish();
    return;
  }

  let running = false;
  let lastPlayed = -Infinity;
  let heroVisible = false;
  let active = false;

  const paint = screenX => titles.forEach(element => {
    const rect = element.getBoundingClientRect();
    const x = screenX - rect.left;
    const color = element.dataset.color || '#FFFFFF';
    const sweep = element.querySelector('.hero-lum-sweep');
    sweep.style.webkitMaskImage = sweep.style.maskImage =
      `linear-gradient(90deg, #000 0, #000 ${x - softEdge}px, transparent ${x}px)`;
    sweep.style.backgroundImage =
      `linear-gradient(90deg, ${color} 0, ${color} ${x - softEdge * 1.1}px, ${tint} ${x - softEdge * .35}px, ${tint} ${x}px)`;
  });

  const play = () => {
    const now = performance.now();
    if (running || now - lastPlayed < 6000 || document.visibilityState !== 'visible') return;
    running = true;
    lastPlayed = now;
    titles.forEach(element => element.classList.remove('lit'));

    const startX = titles[0].getBoundingClientRect().left - softEdge;
    const endX = Math.max(...titles.map(element => element.getBoundingClientRect().right)) + softEdge * 2;
    const startTime = performance.now() + 60;
    paint(startX);

    const frame = time => {
      const progress = Math.max(0, Math.min(1, (time - startTime) / duration));
      const eased = progress < .5
        ? 2 * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 2) / 2;
      paint(startX + (endX - startX) * eased);
      if (progress < 1) requestAnimationFrame(frame);
      else {
        running = false;
        finish();
      }
    };

    requestAnimationFrame(frame);
  };

  const tryPlay = () => { if (heroVisible && active) play(); };
  const wake = () => {
    if (active) return;
    active = true;
    tryPlay();
  };

  ['pointermove', 'pointerdown', 'touchstart', 'keydown', 'wheel', 'scroll'].forEach(type => {
    window.addEventListener(type, wake, { passive: true, once: true });
  });
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => window.setTimeout(wake, 900));

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      heroVisible = entries[0].intersectionRatio >= .5;
      tryPlay();
    }, { threshold: [0, .5] }).observe(hero);
  } else {
    heroVisible = true;
    tryPlay();
  }

  document.addEventListener('visibilitychange', tryPlay);
  window.addEventListener('focus', tryPlay);
  window.addEventListener('pageshow', tryPlay);
  window.addEventListener('resize', tryPlay);

  let pointerLeftAt = performance.now();
  hero.addEventListener('pointerleave', () => { pointerLeftAt = performance.now(); });
  hero.addEventListener('pointerenter', () => {
    if (performance.now() - pointerLeftAt > 8000) {
      lastPlayed = -Infinity;
      wake();
      tryPlay();
    }
  });
  paint(-9999);
})();
