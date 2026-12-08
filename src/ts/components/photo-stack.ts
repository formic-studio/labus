const PINNED = 'data-photo-stack-pinned';

function loadDeferredSource(image: HTMLImageElement): void {
  const { src, srcset, sizes } = image.dataset;
  image.loading = 'eager';
  if (sizes) image.sizes = sizes;
  if (srcset) image.srcset = srcset;
  if (src) image.src = src;
}

export function mount(element: Element, signal: AbortSignal): (() => void) | undefined {
  if (!(element instanceof HTMLElement)) return;

  const stage = element.closest<HTMLElement>('[data-photo-stack-stage]');
  if (!stage?.closest('[data-photo-stack-scene]')) return;

  const photos = Array.from(
    element.querySelectorAll<HTMLImageElement>(':scope > img[data-photo-stack-card]'),
  );
  const first = photos.find((photo) => photo.dataset.photoStackCard === 'front') ?? photos[0];
  if (!first || photos.length < 2) return;

  const cards = [first, ...photos.filter((photo) => photo !== first)].map((image) => {
    const slot = document.createElement('div');
    slot.className = 'photo-stack-slot';
    const frame = document.createElement('div');
    frame.className = 'photo-stack-frame';
    slot.append(frame);

    return {
      image,
      slot,
      frame,
      marker: document.createComment('photo-stack-card'),
      requested: false,
    };
  });
  const copy = stage.querySelector<HTMLElement>(':scope > .about-appearances-copy');
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  const tabIndex = element.getAttribute('tabindex');
  let paintFrame: number | undefined;

  function paint(): void {
    paintFrame = undefined;
    let pinned = -1;
    const positions = cards.map((card, index) => {
      const { top, height } = card.slot.getBoundingClientRect();
      if (top <= 1) pinned = index;
      return { card, top, height };
    });
    const viewport = document.documentElement.clientHeight;

    for (const [index, { card, top, height }] of positions.entries()) {
      const { image, frame } = card;
      const state = frame.dataset.photoStackState;

      if (!card.requested && top <= viewport) {
        card.requested = true;
        if (image.dataset.src || image.dataset.srcset) loadDeferredSource(image);
      }

      if (index < pinned) {
        // A fast scroll can pass several cards before their reveals finish.
        if (state !== 'shown') frame.dataset.photoStackState = 'shown';
      } else if (index === pinned) {
        if (state !== 'playing' && state !== 'shown') frame.dataset.photoStackState = 'playing';
      } else if (state && frame.getBoundingClientRect().top > viewport) {
        delete frame.dataset.photoStackState;
      } else if (!state && top <= height * 0.25) {
        frame.dataset.photoStackState = 'dot';
      }
    }
  }

  function schedule(): void {
    if (element.hasAttribute(PINNED)) paintFrame ??= window.requestAnimationFrame(paint);
  }

  function measureCopy(): void {
    if (!copy || !element.hasAttribute(PINNED)) return;
    copy.style.setProperty('--photo-stack-copy-height', `${String(copy.offsetHeight)}px`);
  }

  const size = typeof ResizeObserver === 'function' ? new ResizeObserver(measureCopy) : undefined;

  function clear(): void {
    if (paintFrame !== undefined) window.cancelAnimationFrame(paintFrame);
    paintFrame = undefined;
    if (!element.hasAttribute(PINNED)) return;

    size?.disconnect();
    copy?.style.removeProperty('--photo-stack-copy-height');
    element.removeAttribute(PINNED);
    if (tabIndex !== null) element.setAttribute('tabindex', tabIndex);

    for (const { image, slot, frame, marker } of cards) {
      marker.replaceWith(image);
      slot.remove();
      delete frame.dataset.photoStackState;
    }
  }

  function syncMotion(): void {
    if (!motion.matches) {
      clear();
      return;
    }

    for (const { image, slot, frame, marker } of cards) {
      image.before(marker);
      frame.append(image);
      element.append(slot);
    }

    element.removeAttribute('tabindex');
    element.setAttribute(PINNED, '');
    if (copy) size?.observe(copy);
    measureCopy();
    schedule();
  }

  motion.addEventListener('change', syncMotion, { signal });
  window.addEventListener('resize', schedule, { signal });
  window.addEventListener('scroll', schedule, { passive: true, signal });
  syncMotion();

  return clear;
}
