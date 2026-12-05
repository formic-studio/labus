const CARD_DURATION_MS = 540;
const CARD_STAGGER_MS = 300;
const BACK_ANGLE = 5.49;
const PINNED = 'data-photo-stack-pinned';
const poseProperties = [
  '--photo-stack-shift',
  '--photo-stack-offset',
  '--photo-stack-rotation',
  '--photo-stack-layer',
];

function setPose(
  card: HTMLElement,
  shift: number,
  depth: number,
  angle: number,
  layer: number,
): void {
  card.style.setProperty('--photo-stack-shift', shift.toFixed(3));
  card.style.setProperty('--photo-stack-offset', `${(-5.8 * depth).toFixed(2)}%`);
  card.style.setProperty('--photo-stack-rotation', `${angle.toFixed(2)}deg`);
  card.style.setProperty('--photo-stack-layer', String(layer));
}

function clearPose(card: HTMLElement): void {
  for (const property of poseProperties) card.style.removeProperty(property);
}

function mountShuffle(
  stack: HTMLElement,
  track: HTMLElement,
  photos: HTMLElement[],
  signal: AbortSignal,
): () => void {
  const fallbackTabIndex = stack.getAttribute('tabindex');
  const steps = photos.length - 1;
  let stepSize = 0;
  let pinTop = 0;
  let frame: number | undefined;
  let lastPosition: number | undefined;
  let paintedCards: HTMLElement[] = [];

  function reset(): void {
    if (frame !== undefined) window.cancelAnimationFrame(frame);
    frame = undefined;
    stepSize = 0;
    lastPosition = undefined;
    track.removeAttribute(PINNED);
    track.style.removeProperty('--photo-stack-track-height');
    stack.style.removeProperty('--photo-stack-pin-top');
    if (fallbackTabIndex !== null) stack.setAttribute('tabindex', fallbackTabIndex);
    for (const card of paintedCards) clearPose(card);
    paintedCards = [];
  }

  function paint(): void {
    frame = undefined;
    if (!stepSize) return;

    const position = Math.max(
      0,
      Math.min(steps, (pinTop - track.getBoundingClientRect().top) / stepSize),
    );
    if (position === lastPosition) return;
    lastPosition = position;

    const index = Math.floor(position);
    const current = photos[index];
    const next = photos[index + 1];
    if (!current) return;
    for (const card of paintedCards) {
      if (card !== current && card !== next) clearPose(card);
    }

    // Let each photograph rest at the front between shuffles.
    const progress = Math.max(0, Math.min(1, (position - index - 0.18) / 0.64));
    const eased = progress * progress * (3 - 2 * progress);
    const sweep = Math.sin(eased * Math.PI) * (index % 2 === 0 ? -1 : 1);
    setPose(current, sweep, eased, BACK_ANGLE * eased + 11 * sweep, eased < 0.5 ? 4 : 0);
    paintedCards = [current];

    if (next) {
      setPose(next, -sweep * 0.13, 1 - eased, BACK_ANGLE * (1 - eased), eased < 0.5 ? 1 : 4);
      paintedCards.push(next);
    }
  }

  function schedule(): void {
    if (stepSize) frame ??= window.requestAnimationFrame(paint);
  }

  function measure(): void {
    const viewport = document.documentElement.clientHeight;
    const height = stack.offsetHeight;
    pinTop = Math.round(Math.max(60, (viewport - height) / 2));

    if (height <= 0 || pinTop + height + 16 > viewport) {
      reset();
      return;
    }

    stepSize = Math.round(Math.max(250, Math.min(480, viewport * 0.5)));
    track.style.setProperty('--photo-stack-track-height', `${String(height + steps * stepSize)}px`);
    stack.style.setProperty('--photo-stack-pin-top', `${String(pinTop)}px`);
    stack.removeAttribute('tabindex');
    track.setAttribute(PINNED, '');
    schedule();
  }

  const resizeObserver =
    typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : undefined;
  resizeObserver?.observe(stack, { box: 'border-box' });
  window.addEventListener('resize', measure, { signal });
  window.addEventListener('scroll', schedule, { passive: true, signal });
  measure();

  return () => {
    resizeObserver?.disconnect();
    window.removeEventListener('resize', measure);
    window.removeEventListener('scroll', schedule);
    reset();
  };
}

export function mount(element: Element, signal: AbortSignal): (() => void) | undefined {
  if (
    !(element instanceof HTMLElement) ||
    typeof IntersectionObserver !== 'function' ||
    typeof element.animate !== 'function'
  ) {
    return;
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const cards = Array.from(
    element.querySelectorAll<HTMLElement>(':scope > [data-photo-stack-card]'),
  );
  if (reducedMotion.matches || cards.length === 0) return;

  const track = element.parentElement;
  const photos = cards.filter((card) => card.matches('img') || card.querySelector('img'));
  const front = photos.find((card) => card.dataset.photoStackCard === 'front') ?? photos.at(-1);
  const stopShuffle =
    track?.hasAttribute('data-photo-stack-track') && front && photos.length > 1
      ? mountShuffle(element, track, [front, ...photos.filter((photo) => photo !== front)], signal)
      : undefined;

  const pendingAttribute = 'data-photo-stack-waiting';
  let animations: Animation[] = [];
  let observer: IntersectionObserver | undefined;
  let revealMargin: string | undefined;
  const resizeObserver =
    typeof ResizeObserver === 'function' ? new ResizeObserver(observe) : undefined;

  function stopObserving(): void {
    observer?.disconnect();
    observer = undefined;
    resizeObserver?.disconnect();
    window.removeEventListener('resize', observe);
  }

  function play(): void {
    stopObserving();
    animations = cards.map((card, index) =>
      card.animate(
        [
          { opacity: 0, transform: 'translateY(16%) scale(0.92)' },
          { opacity: 1, transform: 'none' },
        ],
        {
          delay: index * CARD_STAGGER_MS,
          duration: CARD_DURATION_MS,
          easing: 'cubic-bezier(0.25, 0, 0.25, 1)',
          fill: 'backwards',
        },
      ),
    );
    element.removeAttribute(pendingAttribute);
  }

  function observe(): void {
    if (!element.hasAttribute(pendingAttribute)) return;
    if (track?.hasAttribute('data-photo-stack-track') && !track.hasAttribute(PINNED)) {
      finish();
      return;
    }

    const { height } = element.getBoundingClientRect();
    const viewportHeight = document.documentElement.clientHeight;
    if (height <= 0 || viewportHeight <= 0) return;

    // Jeśli stos się mieści, zostaw miejsce na wejście kart od dołu.
    const spareHeight = viewportHeight - height;
    const bottomInset = Math.floor(Math.min(height * 0.12, Math.max(0, spareHeight / 2)));
    // W niskim oknie czekamy na dół stosu i co najmniej 90% wypełnienia ekranu.
    const topMargin = spareHeight < 0 ? Math.ceil(height - viewportHeight * 0.9) : 0;
    const rootMargin = `${String(topMargin)}px 0px ${String(-bottomInset)}px`;
    if (rootMargin === revealMargin) return;

    revealMargin = rootMargin;
    observer?.disconnect();
    observer = new IntersectionObserver(
      (entries, source) => {
        const entry = entries.at(-1);
        if (source === observer && entry?.isIntersecting && entry.intersectionRatio === 1) {
          play();
        }
      },
      { rootMargin, threshold: 1 },
    );
    observer.observe(element);
  }

  function finish(): void {
    stopObserving();
    element.removeAttribute(pendingAttribute);
    for (const animation of animations) animation.cancel();
    animations = [];
  }

  reducedMotion.addEventListener(
    'change',
    (event) => {
      if (event.matches) {
        finish();
        stopShuffle?.();
      }
    },
    { signal },
  );

  if (!track?.hasAttribute('data-photo-stack-track') || track.hasAttribute(PINNED)) {
    element.setAttribute(pendingAttribute, '');
    resizeObserver?.observe(element);
    window.addEventListener('resize', observe, { signal });
    observe();
  }

  return () => {
    finish();
    stopShuffle?.();
  };
}
