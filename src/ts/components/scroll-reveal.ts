const DURATION_MS = 640;
const GAP_MS = 150;
const SECTION_VISIBILITY = 0.7;
const pendingAttribute = 'data-scroll-reveal-pending';

export function revealOnScroll(
  items: Iterable<Element>,
  keyframes: Keyframe[],
  signal: AbortSignal,
  section?: Element,
): (() => void) | undefined {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (
    reducedMotion.matches ||
    typeof IntersectionObserver !== 'function' ||
    typeof Element.prototype.animate !== 'function'
  ) {
    return;
  }

  const pending = new Set<Element>();
  const animations = new Map<Element, Animation>();
  let sectionObserver: IntersectionObserver | undefined;
  let sectionThreshold: number | undefined;
  let nextStart = 0;

  function show(item: Element): void {
    if (pending.delete(item)) {
      observer.unobserve(item);
      item.removeAttribute(pendingAttribute);
    }
    animations.get(item)?.cancel();
    animations.delete(item);
  }

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = new Set(
        entries
          .filter((entry) => entry.isIntersecting && pending.has(entry.target))
          .map((entry) => entry.target),
      );
      const now = performance.now();

      // Reveal skipped items immediately if a fast scroll reaches a later item first.
      for (const item of pending) {
        if (visible.size === 0) break;
        show(item);
        if (!visible.delete(item)) continue;

        const start = Math.max(now, nextStart);
        nextStart = start + DURATION_MS + GAP_MS;

        const animation = item.animate(keyframes, {
          delay: start - now,
          duration: DURATION_MS,
          easing: 'cubic-bezier(0.25, 0, 0.25, 1)',
          fill: 'backwards',
        });
        animations.set(item, animation);
        animation.addEventListener('finish', () => animations.delete(item), { once: true, signal });
      }
    },
    { rootMargin: '0px 0px -80px 0px' },
  );

  for (const item of items) {
    const { height, top } = item.getBoundingClientRect();
    if ((height > 0 && top < window.innerHeight) || item.matches(':focus-within')) continue;

    pending.add(item);
    item.setAttribute(pendingAttribute, '');
    item.addEventListener(
      'focusin',
      () => {
        show(item);
      },
      { once: true, signal },
    );
  }
  if (!pending.size) return;

  const sizeObserver =
    section && typeof ResizeObserver === 'function' ? new ResizeObserver(wait) : undefined;

  function stopWaiting(): void {
    sectionObserver?.disconnect();
    sectionObserver = undefined;
    sizeObserver?.disconnect();
    window.removeEventListener('resize', wait);
  }

  function wait(): void {
    if (!section) return;

    const height = section.getBoundingClientRect().height;
    const viewport = document.documentElement.clientHeight;
    if (height <= 0 || viewport <= 0) return;

    // Measure against the viewport when the section is taller than the screen.
    const threshold = (Math.min(height, viewport) / height) * SECTION_VISIBILITY;
    if (threshold === sectionThreshold) return;

    sectionThreshold = threshold;
    sectionObserver?.disconnect();
    sectionObserver = new IntersectionObserver(
      ([entry], source) => {
        if (
          source !== sectionObserver ||
          !entry?.isIntersecting ||
          entry.intersectionRatio < threshold
        ) {
          return;
        }

        stopWaiting();
        for (const item of pending) observer.observe(item);
      },
      { threshold },
    );
    sectionObserver.observe(section);
  }

  function clear(): void {
    stopWaiting();
    observer.disconnect();
    for (const item of pending) show(item);
    for (const item of animations.keys()) show(item);
  }

  reducedMotion.addEventListener(
    'change',
    (event) => {
      if (event.matches) clear();
    },
    { signal },
  );

  if (section) {
    sizeObserver?.observe(section);
    window.addEventListener('resize', wait, { signal });
    wait();
  } else {
    for (const item of pending) observer.observe(item);
  }
  return clear;
}

export function mount(element: Element, signal: AbortSignal): (() => void) | undefined {
  return revealOnScroll(
    element.querySelectorAll(':scope > [data-scroll-reveal-item]'),
    [
      { opacity: 0, translate: '0 1.6rem' },
      { opacity: 1, translate: 'none' },
    ],
    signal,
    element.closest('[data-scroll-reveal-section]') ?? element,
  );
}
