import pointerUrl from '../../assets/cursor/pointer.svg?no-inline';

const targetAttribute = 'data-labus-pointer-target';
const pointerColor = '--labus-pointer-color';

export function mount(element: Element, signal: AbortSignal): (() => void) | undefined {
  if (!CSS.supports('mask-image', 'url("")')) return;

  const media = window.matchMedia(
    '(any-hover: hover) and (any-pointer: fine) and (forced-colors: none)',
  );
  const marker = document.createElement('span');
  marker.setAttribute('data-labus-pointer', '');
  marker.setAttribute('aria-hidden', 'true');
  element.append(marker);
  const asset = new Image();

  let assetReady = false;
  let point: { x: number; y: number } | undefined;
  let frame: number | undefined;
  let target: Element | undefined;

  function showNativeCursor(): void {
    target?.removeAttribute(targetAttribute);
    target = undefined;
    marker.removeAttribute('data-visible');
  }

  function paint(): void {
    frame = undefined;
    if (!point || !assetReady) return;

    const { x, y } = point;
    const hovered = document.elementFromPoint(x, y);
    if (!hovered || hovered.closest(':disabled, [aria-disabled="true"]')) {
      showNativeCursor();
      return;
    }

    if (hovered !== target) {
      target?.removeAttribute(targetAttribute);
      target = undefined;

      const style = getComputedStyle(hovered);
      if (style.cursor !== 'pointer') {
        marker.removeAttribute('data-visible');
        return;
      }

      marker.style.setProperty(pointerColor, style.getPropertyValue(pointerColor));
      hovered.setAttribute(targetAttribute, '');
      target = hovered;
    }

    marker.style.translate = `${String(x)}px ${String(y)}px`;
    marker.setAttribute('data-visible', '');
  }

  function schedule(): void {
    if (point) frame ??= window.requestAnimationFrame(paint);
  }

  function reset(): void {
    if (frame !== undefined) window.cancelAnimationFrame(frame);
    frame = undefined;
    point = undefined;
    showNativeCursor();
  }

  function move(event: PointerEvent): void {
    if (!media.matches || event.pointerType !== 'mouse') {
      reset();
      return;
    }

    point = { x: event.clientX, y: event.clientY };
    if (!asset.src) asset.src = pointerUrl;
    schedule();
  }

  asset.addEventListener(
    'load',
    () => {
      assetReady = true;
      schedule();
    },
    { once: true, signal },
  );
  document.addEventListener('pointermove', move, { passive: true, signal });
  document.addEventListener('pointerover', move, { passive: true, signal });
  document.addEventListener(
    'pointerout',
    (event) => {
      if (!event.relatedTarget) reset();
    },
    { signal },
  );
  document.addEventListener('pointercancel', reset, { signal });
  document.addEventListener('visibilitychange', reset, { signal });
  window.addEventListener('blur', reset, { signal });
  window.addEventListener('resize', schedule, { signal });
  window.addEventListener('scroll', schedule, { capture: true, passive: true, signal });
  media.addEventListener('change', reset, { signal });

  return () => {
    reset();
    marker.remove();
  };
}
