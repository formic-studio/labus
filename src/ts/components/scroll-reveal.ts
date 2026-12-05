const DURATION_MS = 480;
const STAGGER_MS = 140;
const pendingAttribute = 'data-scroll-reveal-pending';

export function mount(element: Element, signal: AbortSignal): (() => void) | undefined {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (
    reducedMotion.matches ||
    typeof IntersectionObserver !== 'function' ||
    typeof element.animate !== 'function'
  ) {
    return;
  }

  const pending = new Set<Element>();
  const animations = new Map<Element, Animation>();
  let nextStart = 0;
  let lastEnd = 0;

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

        const earliest =
          item.getAttribute('data-scroll-reveal-item') === 'last' ? lastEnd : nextStart;
        const start = Math.max(now, earliest);
        nextStart = start + STAGGER_MS;
        lastEnd = start + DURATION_MS;

        const animation = item.animate(
          [
            { opacity: 0, translate: '0 1.6rem' },
            { opacity: 1, translate: 'none' },
          ],
          {
            delay: start - now,
            duration: DURATION_MS,
            easing: 'cubic-bezier(0.25, 0, 0.25, 1)',
            fill: 'backwards',
          },
        );
        animations.set(item, animation);
        animation.addEventListener('finish', () => animations.delete(item), { once: true, signal });
      }
    },
    { rootMargin: '0px 0px -24px 0px' },
  );

  for (const item of element.querySelectorAll(':scope > [data-scroll-reveal-item]')) {
    const { height, top } = item.getBoundingClientRect();
    if ((height > 0 && top < window.innerHeight) || item.matches(':focus-within')) continue;

    pending.add(item);
    item.setAttribute(pendingAttribute, '');
    observer.observe(item);
    item.addEventListener(
      'focusin',
      () => {
        show(item);
      },
      { once: true, signal },
    );
  }

  function clear(): void {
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
  return clear;
}
