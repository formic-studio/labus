const PINNED = 'data-photo-stack-pinned';
const ENTRANCE_CARD_MS = 540;
const ENTRANCE_STAGGER_MS = 300;
const MOBILE_ENTRANCE_CARD_MS = 380;
const MOBILE_ENTRANCE_STAGGER_MS = 140;
const ENTRANCE_SCROLL_STEPS = 0.8;
const BACK_OFFSET = -5.8;
const BACK_ROTATION = 5.49;
const EXIT_END = 0.46;
const LAYER_CHANGE = 0.51;
const RETURN_START = 0.56;

interface CardPose {
  layer: number;
  opacity: number;
  shift?: number;
  offset?: number;
  rotation?: number;
}

function clamp(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function ease(value: number): number {
  const progress = clamp(value);
  return progress * progress * (3 - 2 * progress);
}

function setPose(card: HTMLElement, pose: CardPose): void {
  const { layer, opacity, shift = 0, offset = 0, rotation = 0 } = pose;
  card.style.setProperty('--photo-stack-layer', String(layer));
  card.style.setProperty('--photo-stack-opacity', opacity.toFixed(3));
  card.style.setProperty('--photo-stack-shift', shift.toFixed(3));
  card.style.setProperty('--photo-stack-offset', `${offset.toFixed(2)}%`);
  card.style.setProperty('--photo-stack-rotation', `${rotation.toFixed(2)}deg`);
}

function clearPose(card: HTMLElement): void {
  card.style.removeProperty('--photo-stack-layer');
  card.style.removeProperty('--photo-stack-opacity');
  card.style.removeProperty('--photo-stack-shift');
  card.style.removeProperty('--photo-stack-offset');
  card.style.removeProperty('--photo-stack-rotation');
}

function loadDeferredSource(image: HTMLImageElement): void {
  const { src, srcset, sizes } = image.dataset;
  if (sizes) image.sizes = sizes;
  if (srcset) image.srcset = srcset;
  if (src) image.src = src;
}

export function mount(element: Element, signal: AbortSignal): (() => void) | undefined {
  if (!(element instanceof HTMLElement)) return;

  const section = element.closest<HTMLElement>('[data-photo-stack-scene]');
  const stage = section?.querySelector<HTMLElement>(':scope > [data-photo-stack-stage]');
  if (!section || !stage?.contains(element)) return;
  const scene = section;
  const pinnedStage = stage;

  const photos = Array.from(
    element.querySelectorAll<HTMLImageElement>(':scope > img[data-photo-stack-card]'),
  );
  const first = photos.find((photo) => photo.dataset.photoStackCard === 'front') ?? photos[0];
  const second = photos.find((photo) => photo !== first);
  if (!first || !second) return;

  const cards = [first, ...photos.filter((photo) => photo !== first)] as const;
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  if (typeof motion.addEventListener !== 'function') return;
  const compact = window.matchMedia('(width < 992px)');
  const tabIndex = element.getAttribute('tabindex');
  const backing = second.cloneNode() as HTMLImageElement;
  backing.className = 'photo-stack-card photo-stack-backing';
  backing.removeAttribute('id');
  backing.removeAttribute('data-photo-stack-card');
  backing.alt = '';
  backing.setAttribute('aria-hidden', 'true');
  // Bricks observes its own image, so the decorative copy needs its responsive source.
  loadDeferredSource(backing);

  const orange = element.querySelector<HTMLElement>(':scope > [data-photo-stack-card="orange"]');
  const entranceCards = orange ? [backing, orange, first] : [backing, first];
  const entranceSteps = typeof element.animate === 'function' ? ENTRANCE_SCROLL_STEPS : 0;
  const steps = entranceSteps + cards.length;

  let distance = 0;
  let previousIndex = -1;
  let previousProgress = 0;
  let frame: number | undefined;
  let focusFrame: number | undefined;
  let paintedCards: HTMLElement[] = [];
  let entrance: Animation[] = [];
  let entranceDuration = 0;
  let frontRequested = false;

  function finishEntrance(): void {
    for (const animation of entrance) {
      animation.onfinish = null;
      animation.cancel();
    }
    entrance = [];
  }

  function paintEntrance(scrolled: number, entranceDistance: number): void {
    const last = entrance.at(-1);
    if (!last) return;

    if (last.playState === 'paused') {
      const { top, bottom, height } = element.getBoundingClientRect();
      const viewport = document.documentElement.clientHeight;
      const bottomInset = Math.min(height * 0.12, Math.max(0, (viewport - height) / 2));
      const mobile = compact.matches;

      if (mobile && !frontRequested && top <= viewport + 520) {
        frontRequested = true;
        loadDeferredSource(cards[0]);
        cards[0].loading = 'eager';
      }

      const visible = mobile ? top <= viewport * 0.74 : bottom <= viewport - bottomInset;
      if (scrolled < 0 && !visible) return;

      const duration = mobile ? MOBILE_ENTRANCE_CARD_MS : ENTRANCE_CARD_MS;
      const stagger = mobile ? MOBILE_ENTRANCE_STAGGER_MS : ENTRANCE_STAGGER_MS;
      entranceDuration = duration + (entrance.length - 1) * stagger;
      for (const [index, animation] of entrance.entries()) {
        animation.effect?.updateTiming({ duration, delay: index * stagger });
        animation.play();
      }
    }

    // Let fast scrolling advance the entrance so it settles before the first shuffle.
    const scrollTime = clamp(scrolled / entranceDistance) * entranceDuration;
    if (scrollTime >= entranceDuration) {
      finishEntrance();
    } else if (scrollTime > Number(last.currentTime)) {
      for (const animation of entrance) animation.currentTime = scrollTime;
    }
  }

  function paint(): void {
    frame = undefined;
    if (!distance) return;

    const scrolled = -scene.getBoundingClientRect().top;
    const entranceDistance = (distance * entranceSteps) / steps;
    paintEntrance(scrolled, entranceDistance);

    const position =
      clamp((scrolled - entranceDistance) / (distance - entranceDistance)) * cards.length;
    const index = Math.min(Math.floor(position), cards.length - 1);
    const active = cards[index];
    if (!active) return;

    const next = cards[index + 1];
    const progress = next ? clamp((position - index - 0.18) / 0.76) : 0;
    const incoming = progress > 0 ? next : undefined;
    if (index === previousIndex && progress === previousProgress) return;
    previousIndex = index;
    previousProgress = progress;

    const rear = cards[index - 1] ?? backing;
    const lift = ease(progress / EXIT_END);
    const tuck = ease((progress - RETURN_START) / (1 - RETURN_START));
    const sweep = lift - tuck;

    for (const card of paintedCards) {
      if (card !== active && card !== incoming && card !== rear) {
        clearPose(card);
      }
    }

    setPose(rear, { layer: 0, opacity: 1 - tuck, offset: BACK_OFFSET, rotation: BACK_ROTATION });
    // Change layers while the photo is fully clear of the stack, before it starts to return.
    setPose(active, {
      layer: progress < LAYER_CHANGE ? 4 : 1,
      opacity: 1,
      shift: -sweep,
      offset: BACK_OFFSET * tuck - 3.2 * sweep,
      rotation: BACK_ROTATION * tuck - 10 * sweep,
    });
    paintedCards = [rear, active];

    if (incoming) {
      setPose(incoming, { layer: 3, opacity: 1 });
      paintedCards.push(incoming);
    }
  }

  function schedule(): void {
    if (distance) frame ??= window.requestAnimationFrame(paint);
  }

  function measure(): void {
    if (!scene.hasAttribute(PINNED)) return;
    distance = Number.parseFloat(getComputedStyle(scene, '::after').height) || 0;
    if (!distance) {
      clear();
      return;
    }
    previousIndex = -1;
    schedule();
  }

  function clear(): void {
    if (frame !== undefined) window.cancelAnimationFrame(frame);
    if (focusFrame !== undefined) window.cancelAnimationFrame(focusFrame);
    frame = undefined;
    focusFrame = undefined;
    distance = 0;
    previousIndex = -1;
    finishEntrance();
    scene.removeAttribute(PINNED);
    scene.style.removeProperty('--photo-stack-steps');
    if (tabIndex !== null) element.setAttribute('tabindex', tabIndex);
    backing.remove();
    for (const card of paintedCards) clearPose(card);
    paintedCards = [];
  }

  function syncMotion(): void {
    if (!motion.matches) {
      clear();
      return;
    }

    element.append(backing);
    element.removeAttribute('tabindex');
    scene.style.setProperty('--photo-stack-steps', String(steps));
    scene.setAttribute(PINNED, '');
    setPose(cards[0], { layer: 4, opacity: 1 });
    setPose(backing, { layer: 0, opacity: 1, offset: BACK_OFFSET, rotation: BACK_ROTATION });
    paintedCards = [cards[0], backing];
    if (entranceSteps) {
      entrance = entranceCards.map((card) => {
        const animation = card.animate(
          [
            { opacity: 0, transform: 'translateY(16%) scale(0.92)' },
            { opacity: 1, transform: 'none' },
          ],
          {
            duration: ENTRANCE_CARD_MS,
            easing: 'cubic-bezier(0.25, 0, 0.25, 1)',
            fill: 'both',
          },
        );
        animation.pause();
        animation.currentTime = 0;
        return animation;
      });
      const last = entrance.at(-1);
      if (last) last.onfinish = finishEntrance;
    }
    measure();
  }

  function showFocusedLink(event: FocusEvent): void {
    if (!distance || !(event.target instanceof HTMLElement)) return;
    const target = event.target;
    if (focusFrame !== undefined) window.cancelAnimationFrame(focusFrame);

    focusFrame = window.requestAnimationFrame(() => {
      focusFrame = undefined;
      if (target !== document.activeElement) return;

      const { top, bottom, height } = target.getBoundingClientRect();
      const viewport = document.documentElement.clientHeight;
      if (top >= 0 && top < viewport && (bottom <= viewport || height >= viewport)) return;

      const pinEnd = scene.getBoundingClientRect().top + window.scrollY + distance;
      const offsetInStage = top - pinnedStage.getBoundingClientRect().top;
      const inset = Math.max(12, Math.min(96, (viewport - height) / 2));
      window.scrollTo({ top: pinEnd + offsetInStage - inset, behavior: 'instant' });
    });
  }

  const size = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : undefined;
  size?.observe(stage);
  motion.addEventListener('change', syncMotion, { signal });
  stage.addEventListener('focusin', showFocusedLink, { signal });
  window.addEventListener('resize', measure, { signal });
  window.addEventListener('scroll', schedule, { passive: true, signal });
  syncMotion();

  return () => {
    size?.disconnect();
    clear();
  };
}
