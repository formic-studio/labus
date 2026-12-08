const ACTIVE = 'data-photo-parallax-active';
const TRAVEL = 7.5;

export function mount(element: Element, signal: AbortSignal): (() => void) | undefined {
  if (
    !(element instanceof HTMLElement) ||
    element.closest('[data-component="photo-stack"]') ||
    typeof IntersectionObserver !== 'function'
  ) {
    return;
  }

  const photoFrame = element;
  const background = photoFrame.dataset.photoParallax === 'background';
  const media = photoFrame.querySelectorAll(':scope > img, :scope > picture');
  if (!background && !media.length) return;

  const layer = background ? undefined : document.createElement('div');
  if (layer) layer.className = 'photo-parallax-media';

  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  let visible = false;
  let frame: number | undefined;

  function paint(): void {
    frame = undefined;
    if (!visible || !motion.matches) return;

    const viewport = document.documentElement.clientHeight;
    const { top, height } = photoFrame.getBoundingClientRect();
    const progress = Math.max(0, Math.min(1, (viewport - top) / (viewport + height)));
    photoFrame.style.setProperty(
      '--photo-parallax-y',
      `${((2 * progress - 1) * TRAVEL).toFixed(3)}%`,
    );
    if (!photoFrame.hasAttribute(ACTIVE)) photoFrame.setAttribute(ACTIVE, '');
  }

  function schedule(): void {
    if (visible && frame === undefined) frame = window.requestAnimationFrame(paint);
  }

  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    schedule();
  });
  const size = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : undefined;

  function clear(): void {
    intersection.disconnect();
    size?.disconnect();
    visible = false;
    if (frame !== undefined) window.cancelAnimationFrame(frame);
    frame = undefined;
    photoFrame.removeAttribute(ACTIVE);
    photoFrame.style.removeProperty('--photo-parallax-y');
    layer?.replaceWith(...layer.childNodes);
  }

  function syncMotion(): void {
    if (!motion.matches) {
      clear();
      return;
    }

    if (layer && !layer.parentNode) {
      media[0]?.before(layer);
      layer.append(...media);
    }
    intersection.observe(photoFrame);
    size?.observe(photoFrame);
  }

  motion.addEventListener('change', syncMotion, { signal });
  window.addEventListener('scroll', schedule, { passive: true, signal });
  window.addEventListener('resize', schedule, { signal });
  syncMotion();

  return clear;
}
