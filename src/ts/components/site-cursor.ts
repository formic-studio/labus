import haloUrl from '../../assets/cursor/pointer-halo.svg?no-inline';
import pointerUrl from '../../assets/cursor/pointer.svg?no-inline';

const targetAttribute = 'data-labus-pointer-target';
const readyAttribute = 'data-labus-pointer-ready';
const controls = ':any-link, button, summary, label, input[type="checkbox"]';
const colorProperties = ['--labus-pointer-color', '--labus-pointer-halo-color'];

export function mount(element: Element, signal: AbortSignal): (() => void) | undefined {
  if (!CSS.supports('mask-image', 'url("")')) return;

  const media = window.matchMedia(
    '(any-hover: hover) and (any-pointer: fine) and (forced-colors: none)',
  );
  const marker = document.createElement('span');
  marker.setAttribute('data-labus-pointer', '');
  marker.setAttribute('aria-hidden', 'true');
  element.append(marker);
  const assets = [pointerUrl, haloUrl].map((url) => ({ url, image: new Image() }));

  let pendingAssets = assets.length;
  let assetsRequested = false;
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
    if (!point || pendingAssets) return;

    element.toggleAttribute(readyAttribute, true);

    const { x, y } = point;
    const hovered = document.elementFromPoint(x, y);
    if (!hovered || hovered.closest(':disabled, [aria-disabled="true"]')) {
      showNativeCursor();
      return;
    }

    if (hovered !== target) {
      target?.removeAttribute(targetAttribute);
      target = undefined;
    }

    const style = getComputedStyle(hovered);
    const brandedControl =
      style.cursor === 'none' &&
      style.getPropertyValue('--labus-control-cursor').trim() === 'none' &&
      hovered.closest(controls);
    if (style.cursor !== 'pointer' && !brandedControl && !hovered.hasAttribute(targetAttribute)) {
      showNativeCursor();
      return;
    }

    if (hovered !== target) {
      for (const color of colorProperties) {
        marker.style.setProperty(color, style.getPropertyValue(color));
      }
      if (style.cursor === 'pointer') hovered.setAttribute(targetAttribute, '');
      target = hovered;
    }

    marker.style.translate = `${String(x)}px ${String(y)}px`;
    marker.toggleAttribute('data-visible', true);
  }

  function schedule(): void {
    if (point) frame ??= window.requestAnimationFrame(paint);
  }

  function cancelFrame(): void {
    if (frame !== undefined) window.cancelAnimationFrame(frame);
    frame = undefined;
  }

  function reset(): void {
    cancelFrame();
    point = undefined;
    element.removeAttribute(readyAttribute);
    showNativeCursor();
  }

  function requestAssets(): void {
    if (assetsRequested) return;
    assetsRequested = true;
    for (const { image, url } of assets) image.src = url;
  }

  function move(event: PointerEvent): void {
    if (!media.matches || event.pointerType !== 'mouse') {
      reset();
      return;
    }

    point = { x: event.clientX, y: event.clientY };
    requestAssets();
    if (event.type === 'pointerover' && !pendingAssets) {
      cancelFrame();
      paint();
      return;
    }
    schedule();
  }

  for (const { image } of assets) {
    image.addEventListener(
      'load',
      () => {
        pendingAssets -= 1;
        if (!pendingAssets) schedule();
      },
      { once: true, signal },
    );
  }
  document.addEventListener('pointermove', move, { passive: true, signal });
  document.addEventListener('pointerover', move, { capture: true, passive: true, signal });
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
  if (media.matches) requestAssets();

  return () => {
    reset();
    marker.remove();
  };
}
