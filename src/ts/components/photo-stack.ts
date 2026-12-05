const PINNED = 'data-photo-stack-pinned';
const OPACITY = '--photo-stack-opacity';
const TOP_LAYER = 'data-photo-stack-next';

function clamp(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function clearCard(card: HTMLElement): void {
  card.style.removeProperty(OPACITY);
  card.removeAttribute(TOP_LAYER);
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
  let previousPosition: number | undefined;
  let frame: number | undefined;
  let focusFrame: number | undefined;
  let current: HTMLElement | undefined;
  let next: HTMLElement | undefined;

  function paint(): void {
    frame = undefined;
    if (!distance) return;

    const position = clamp(-scene.getBoundingClientRect().top / distance) * cards.length;
    if (position === previousPosition) return;
    previousPosition = position;

    const index = Math.min(Math.floor(position), cards.length - 1);
    const active = cards[index];
    const incoming = cards[index + 1];

    if (current && current !== active) clearCard(current);
    if (next && next !== incoming) clearCard(next);
    if (active && current !== active) active.style.setProperty(OPACITY, '1');

    // Keep each image fully visible before letting the next image fade over it.
    if (incoming) {
      const progress = clamp((position - index - 0.62) / 0.38);
      const opacity = progress * progress * (3 - 2 * progress);
      incoming.style.setProperty(OPACITY, opacity.toFixed(3));
      incoming.setAttribute(TOP_LAYER, '');
    }

    current = active;
    next = incoming;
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
    previousPosition = undefined;
    schedule();
  }

  function clear(): void {
    if (frame !== undefined) window.cancelAnimationFrame(frame);
    if (focusFrame !== undefined) window.cancelAnimationFrame(focusFrame);
    frame = undefined;
    focusFrame = undefined;
    distance = 0;
    previousPosition = undefined;
    scene.removeAttribute(PINNED);
    scene.style.removeProperty('--photo-stack-steps');
    if (tabIndex !== null) element.setAttribute('tabindex', tabIndex);
    backing.remove();
    if (current) clearCard(current);
    if (next) clearCard(next);
    current = undefined;
    next = undefined;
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
    current = cards[0];
    current.style.setProperty(OPACITY, '1');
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
