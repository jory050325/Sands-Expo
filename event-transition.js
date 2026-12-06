/* Shared-image transition from an event card into its detail page. */
(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FLIGHT_KEY = 'sands-event-flight';
  const TARGET_KEY = 'sands-event-image-target';
  const DURATION = 700;
  const EASING = 'cubic-bezier(.22,.7,.2,1)';
  const sessionStore = (() => { try { return window.sessionStorage; } catch { return null; } })();
  const localStore = (() => { try { return window.localStorage; } catch { return null; } })();

  const read = (storage, key) => {
    try { return JSON.parse(storage.getItem(key) || 'null'); } catch { return null; }
  };
  const save = (storage, key, value) => {
    try { storage.setItem(key, JSON.stringify(value)); } catch {}
  };
  const rect = element => {
    const box = element.getBoundingClientRect();
    return { x: box.left, y: box.top, w: box.width, h: box.height };
  };
  const interpolate = (from, to, progress) => ({
    x: from.x + (to.x - from.x) * progress,
    y: from.y + (to.y - from.y) * progress,
    w: from.w + (to.w - from.w) * progress,
    h: from.h + (to.h - from.h) * progress
  });

  const removeStaleFlights = () => {
    if (document.body?.classList.contains('event-arriving')) return;
    document.querySelectorAll('.event-flight,.event-flight-veil').forEach(node => node.remove());
    document.querySelectorAll('.event-flight-source-hidden').forEach(node => node.classList.remove('event-flight-source-hidden'));
  };
  window.addEventListener('pageshow', removeStaleFlights);

  if (reduceMotion || !Element.prototype.animate) return;

  const makeFlight = (src, from, to, duration, easing) => {
    const node = document.createElement('div');
    node.className = 'event-flight';
    Object.assign(node.style, {
      left: `${to.x}px`, top: `${to.y}px`, width: `${to.w}px`, height: `${to.h}px`
    });

    const image = document.createElement('img');
    image.src = src;
    image.alt = '';
    image.decoding = 'sync';
    node.append(image);

    const scale = Math.max(from.w / to.w, from.h / to.h);
    const clipY = Math.max(0, (to.h - from.h / scale) / 2);
    const clipX = Math.max(0, (to.w - from.w / scale) / 2);
    const dx = from.x + from.w / 2 - (to.x + to.w / 2);
    const dy = from.y + from.h / 2 - (to.y + to.h / 2);
    document.body.append(node);

    const animation = node.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(${scale})`, clipPath: `inset(${clipY}px ${clipX}px ${clipY}px ${clipX}px)` },
      { transform: 'translate(0, 0) scale(1)', clipPath: 'inset(0 0 0 0)' }
    ], { duration, easing, fill: 'forwards' });

    return {
      node,
      animation,
      position: () => interpolate(from, to, animation.effect.getComputedTiming().progress || 0)
    };
  };

  const getTarget = () => {
    const viewportWidth = document.documentElement.clientWidth;
    const viewportHeight = window.innerHeight;
    const previous = read(localStore, TARGET_KEY);
    if (previous && Math.abs(previous.vw - viewportWidth) < 4 && Math.abs(previous.vh - viewportHeight) < 4) return previous.rect;

    const width = Math.min(viewportWidth * .42, 640);
    const height = width / 1.22;
    return {
      x: viewportWidth - Math.max(34, viewportWidth * .075) - width,
      y: Math.max(118, (viewportHeight + 78 - height) / 2),
      w: width,
      h: height
    };
  };

  // Capture before the card's normal click handler so the transition can own the navigation.
  document.addEventListener('click', event => {
    const card = event.target.closest('a.event-card[href*="detail.html"]');
    if (!card || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const image = card.querySelector(':scope > img');
    if (!image || !image.complete || !image.naturalWidth) return;

    const from = rect(image);
    if (!from.w || !from.h) return;

    event.preventDefault();
    event.stopPropagation();

    const destination = new URL(card.href, location.href);
    const id = destination.searchParams.get('id');
    const src = image.currentSrc || image.src;
    const startTime = Date.now();
    const veil = document.createElement('div');
    veil.className = 'event-flight-veil';
    document.body.append(veil);

    const flight = makeFlight(src, from, getTarget(), DURATION, EASING);
    image.classList.add('event-flight-source-hidden');
    veil.animate([{ opacity: 0 }, { opacity: .82 }], { duration: 220, easing: 'ease-out', fill: 'forwards' });

    const persist = () => save(sessionStore, FLIGHT_KEY, {
      id, src, startTime, savedAt: Date.now(), rect: flight.position()
    });
    persist();
    let frame = 0;
    const keepPosition = () => {
      if (!flight.node.isConnected) return;
      if (++frame % 3 === 0) persist();
      requestAnimationFrame(keepPosition);
    };
    requestAnimationFrame(keepPosition);
    window.addEventListener('pagehide', persist, { once: true });

    window.setTimeout(() => location.assign(destination.href), 30);
  }, true);

  // On the detail page, remember the real destination for the next card transition.
  const destination = document.querySelector('.detail-page #detail-image');
  if (!destination) return;

  const targetRect = () => save(localStore, TARGET_KEY, {
    vw: document.documentElement.clientWidth,
    vh: window.innerHeight,
    rect: rect(destination)
  });
  requestAnimationFrame(targetRect);
  window.addEventListener('resize', targetRect, { passive: true });

  const flightData = read(sessionStore, FLIGHT_KEY);
  try { sessionStore?.removeItem(FLIGHT_KEY); } catch {}
  const eventId = new URLSearchParams(location.search).get('id');
  const earlyImage = document.getElementById('event-flight-early');
  const isCurrent = flightData && flightData.id === eventId && Date.now() - flightData.savedAt < 6000 && flightData.rect?.w > 0;

  if (!isCurrent) {
    earlyImage?.remove();
    document.documentElement.classList.remove('event-transition-pending');
    return;
  }

  const to = rect(destination);
  const remaining = Math.max(320, DURATION - (Date.now() - flightData.startTime));
  const flight = makeFlight(flightData.src, flightData.rect, to, remaining, 'cubic-bezier(.25,.6,.25,1)');
  earlyImage?.remove();
  document.documentElement.classList.remove('event-transition-pending');
  document.body.classList.add('event-arriving');

  flight.animation.onfinish = () => {
    document.body.classList.remove('event-arriving');
    flight.node.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: 'forwards' }).onfinish = () => flight.node.remove();
  };
})();
