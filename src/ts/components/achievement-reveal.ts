const start = 0.88;
const end = 0.52;
const progressProperty = '--achievement-reveal-progress';
const revealAttribute = 'data-achievement-reveal';

function setProgress(group: HTMLElement, progress: number): void {
  if (progress >= 1) {
    if (!group.hasAttribute(revealAttribute)) return;
    group.removeAttribute(revealAttribute);
    group.style.removeProperty(progressProperty);
    return;
  }

  const clamped = Math.max(0, progress);
  const eased = clamped * clamped * (3 - 2 * clamped);
  const value = eased.toFixed(4);
  if (group.style.getPropertyValue(progressProperty) === value) return;

  group.style.setProperty(progressProperty, value);
  group.setAttribute(revealAttribute, value === '0.0000' ? 'pending' : 'active');
}

export function mountAchievementReveal(
  root: HTMLElement,
  list: HTMLElement,
  groups: HTMLElement[],
  desktop: MediaQueryList,
  reducedMotion: MediaQueryList,
  singlePage: boolean,
  signal: AbortSignal,
): () => void {
  let frame: number | undefined;
  let viewportWidth = 0;
  let viewportHeight = 0;
  let pinned = false;

  function paint(): void {
    frame = undefined;
    const { clientHeight: viewport, clientWidth: width } = document.documentElement;
    if (!viewport) return;

    const top = root.getBoundingClientRect().top;
    const inset = Math.max(120, viewport * 0.14);
    const visible = groups.filter((group) => !group.hidden);
    const step = viewport * 0.4;
    const firstAtPin = 0.65;

    // Keep the current scroll range if an accordion changes height during the sequence.
    if (top >= inset || width !== viewportWidth || viewport !== viewportHeight) {
      const height = list.offsetHeight;
      pinned =
        singlePage &&
        desktop.matches &&
        visible.length > 1 &&
        height > 0 &&
        height <= viewport - inset - Math.max(32, viewport * 0.07);
      viewportWidth = width;
      viewportHeight = viewport;
      root.toggleAttribute('data-achievements-pinned', pinned);
      if (pinned) {
        root.style.setProperty('--achievements-pin-top', `${String(inset)}px`);
        root.style.setProperty(
          '--achievements-pin-distance',
          `${String(step * (visible.length - firstAtPin + 0.3))}px`,
        );
      }
    }

    if (pinned) {
      const position =
        top > inset
          ? (firstAtPin * (start * viewport - top)) / (start * viewport - inset)
          : firstAtPin + (inset - top) / step;
      visible.forEach((group, index) => {
        setProgress(group, position - index);
      });
      return;
    }

    const listTop = list.getBoundingClientRect().top;
    const groupTops = visible.map((group) => listTop + group.offsetTop);
    visible.forEach((group, index) => {
      const groupTop = groupTops[index] ?? listTop;
      setProgress(group, (start - groupTop / viewport) / (start - end));
    });
  }

  function schedule(): void {
    if (!reducedMotion.matches) frame ??= window.requestAnimationFrame(paint);
  }

  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : undefined;

  function clear(): void {
    if (frame !== undefined) window.cancelAnimationFrame(frame);
    frame = undefined;
    observer?.disconnect();
    viewportWidth = 0;
    viewportHeight = 0;
    pinned = false;
    root.removeAttribute('data-achievements-scroll');
    root.removeAttribute('data-achievements-pinned');
    root.style.removeProperty('--achievements-pin-top');
    root.style.removeProperty('--achievements-pin-distance');
    for (const group of groups) setProgress(group, 1);
  }

  function syncMotion(): void {
    if (reducedMotion.matches) {
      clear();
      return;
    }

    root.setAttribute('data-achievements-scroll', '');
    observer?.observe(list);
    paint();
  }

  reducedMotion.addEventListener('change', syncMotion, { signal });
  desktop.addEventListener('change', schedule, { signal });
  window.addEventListener('scroll', schedule, { passive: true, signal });
  window.addEventListener('resize', schedule, { signal });
  syncMotion();
  return clear;
}
