const PINNED = 'data-photo-stack-pinned';
const BACK_OFFSET = -5.8;
const BACK_ROTATION = 5.49;
const HANDOFF = 0.55;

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
  const tabIndex = element.getAttribute('tabindex');
  const backing = second.cloneNode() as HTMLImageElement;
  backing.className = 'photo-stack-card photo-stack-backing';
  backing.removeAttribute('id');
  backing.removeAttribute('data-photo-stack-card');
  backing.alt = '';
  backing.setAttribute('aria-hidden', 'true');

  let distance = 0;
  let previousIndex = -1;
  let previousProgress = 0;
  let frame: number | undefined;
  let focusFrame: number | undefined;
  let paintedCards: HTMLElement[] = [];

  function paint(): void {
    frame = undefined;
    if (!distance) return;

    const position = clamp(-scene.getBoundingClientRect().top / distance) * cards.length;
    const index = Math.min(Math.floor(position), cards.length - 1);
    const active = cards[index];
    if (!active) return;

    const incoming = cards[index + 1];
    const progress = incoming ? clamp((position - index - 0.34) / 0.56) : 0;
    if (index === previousIndex && progress === previousProgress) return;
    previousIndex = index;
    previousProgress = progress;

    const rear = cards[index - 1] ?? backing;
    const lift = ease(progress / HANDOFF);
    const tuck = ease((progress - HANDOFF) / (1 - HANDOFF));
    const sweep = lift - tuck;

    for (const card of paintedCards) {
      if (card !== active && card !== incoming && card !== rear) {
        clearPose(card);
      }
    }

    setPose(rear, { layer: 0, opacity: 1 - tuck, offset: BACK_OFFSET, rotation: BACK_ROTATION });
    // At the widest point of the sweep, tuck the outgoing photo behind the new front photo.
    setPose(active, {
      layer: progress < HANDOFF ? 3 : 0,
      opacity: 1,
      shift: -sweep,
      offset: BACK_OFFSET * tuck - 2.4 * sweep,
      rotation: BACK_ROTATION * tuck - 13 * sweep,
    });
    paintedCards = [rear, active];

    if (incoming) {
      setPose(incoming, { layer: 2, opacity: ease(progress / 0.28) });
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
    scene.style.setProperty('--photo-stack-steps', String(cards.length));
    scene.setAttribute(PINNED, '');
    setPose(cards[0], { layer: 3, opacity: 1 });
    setPose(backing, { layer: 0, opacity: 1, offset: BACK_OFFSET, rotation: BACK_ROTATION });
    paintedCards = [cards[0], backing];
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
